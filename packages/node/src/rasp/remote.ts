import * as http from 'node:http';
import * as https from 'node:https';
import { getClient, makeDsn, suppressTracing } from '@mytracelight/core';
import { getHttpAgent } from '../transports/http';
import { type DecoyHashes, parseRemoteDecoys } from './decoys';
import { parseMode, parseSsrfPolicy } from './policy';
import type { RaspAllowRule, RaspCategory, RaspConfig, RaspMode, RaspRemoteConfig, RaspSsrfPolicy } from './types';

const TIMEOUT_MS = 10_000;
const MAX_RESPONSE_LENGTH = 1024 * 1024;

/** The project's settings on the server. Absent fields keep the local value. */
export interface RemoteSettings {
  mode?: RaspMode;
  categories?: Partial<Record<RaspCategory, RaspMode>>;
  disabledRules?: string[];
  allowlist?: RaspAllowRule[];
  ssrf?: RaspSsrfPolicy;
  maxBodyBytes?: number;
  decoys?: DecoyHashes;
}

function parseList<T>(value: unknown, isItem: (item: unknown) => boolean): T[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value) || !value.every(isItem)) {
    throw new TypeError('rasp: malformed remote configuration');
  }
  return value as T[];
}

const isString = (value: unknown): boolean => typeof value === 'string';
const isObject = (value: unknown): boolean => typeof value === 'object' && value !== null && !Array.isArray(value);
const isOptional = (value: unknown, test: (item: unknown) => boolean): boolean => value === undefined || test(value);

function isAllowRule(item: unknown): boolean {
  if (!isObject(item)) {
    return false;
  }
  const { route, method, ip, param, categories, rules } = item as Record<string, unknown>;
  const isStringList = (value: unknown): boolean => Array.isArray(value) && value.every(isString);
  return (
    [route, method, ip, param].every(field => isOptional(field, isString)) &&
    [categories, rules].every(field => isOptional(field, isStringList))
  );
}

/** Validates the response. Throws when it is malformed: a partly applied configuration could silently stop blocking. */
export function parseRemoteSettings(json: string): RemoteSettings {
  const doc: unknown = JSON.parse(json);
  if (!isObject(doc)) {
    throw new TypeError('rasp: malformed remote configuration');
  }
  const { mode, categories, disabledRules, allowlist, ssrf, maxBodyBytes, decoys } = doc as Record<string, unknown>;
  return {
    mode: mode === undefined || mode === null ? undefined : parseMode(mode),
    categories: isObject(categories)
      ? Object.fromEntries(Object.entries(categories as object).map(([name, value]) => [name, parseMode(value)]))
      : undefined,
    disabledRules: parseList(disabledRules, isString),
    allowlist: parseList(allowlist, isAllowRule),
    ssrf: ssrf === undefined || ssrf === null ? undefined : parseSsrfPolicy(ssrf),
    maxBodyBytes: typeof maxBodyBytes === 'number' ? maxBodyBytes : undefined,
    decoys: parseRemoteDecoys(decoys),
  };
}

/** The remote allowlist and disabled rules are added to the local ones. Everything else overrides the local value. */
export function mergeRemoteSettings(local: RaspConfig, remote: RemoteSettings): RaspConfig {
  return {
    ...local,
    mode: remote.mode ?? local.mode,
    // A remote default mode overrides the local modes per category, unless the server sets them too.
    categories: { ...(remote.mode === undefined && local.categories), ...remote.categories },
    disabledRules: [...(local.disabledRules ?? []), ...(remote.disabledRules ?? [])],
    allowlist: [...(local.allowlist ?? []), ...(remote.allowlist ?? [])],
    ssrf: remote.ssrf ?? local.ssrf,
    maxBodyBytes: remote.maxBodyBytes ?? local.maxBodyBytes,
  };
}

/** Fetches the project's settings. With `background`, the request does not keep the process alive. */
export async function fetchRemoteSettings(
  config: RaspConfig,
  remote: RaspRemoteConfig,
  background: boolean,
): Promise<RemoteSettings> {
  const dsnString = remote.dsn || (config.client ?? getClient())?.getOptions().dsn;
  const dsn = dsnString && makeDsn(dsnString);
  if (!dsn) {
    throw new Error('rasp: the remote configuration needs a valid DSN');
  }
  const base = `${dsn.protocol}://${dsn.host}${dsn.port && `:${dsn.port}`}${dsn.path && `/${dsn.path}`}`;
  const project = `${encodeURIComponent(remote.org)}/${encodeURIComponent(remote.project)}`;
  const url = new URL(`${base}/api/0/projects/${project}/rasp/config/`);
  return parseRemoteSettings(
    await get(url, { Accept: 'application/json', Authorization: `DSN ${dsnString}` }, background),
  );
}

function get(url: URL, headers: Record<string, string>, background: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    suppressTracing(() => {
      const options = {
        headers,
        agent: getHttpAgent(url, { keepAlive: false }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      };
      const request = (url.protocol === 'https:' ? https : http).get(url, options, response => {
        if (response.statusCode !== 200) {
          response.resume();
          reject(new Error(`rasp: the remote configuration request failed with status ${response.statusCode}`));
          return;
        }
        let body = '';
        response.setEncoding('utf8');
        response.on('data', (chunk: string) => {
          body += chunk;
          if (body.length > MAX_RESPONSE_LENGTH) {
            response.destroy(new Error('rasp: the remote configuration is too large'));
          }
        });
        response.on('end', () => resolve(body));
        response.on('error', reject);
      });
      request.on('error', reject);
      if (background) {
        request.on('socket', socket => socket.unref());
      }
    });
  });
}
