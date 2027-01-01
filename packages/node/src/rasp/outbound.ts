import * as dns from 'node:dns';
import * as http from 'node:http';
import * as https from 'node:https';
import { isIP, type LookupFunction } from 'node:net';
import { getCurrentAgent, type RaspAgent } from './agent';
import { getRaspContext } from './context';
import { failOpen } from './failOpen';
import type { RequestInput, RequestInspection } from './inspection';
import { classifyHost, classifyIp, hostOfUrl, type InternalKind, stripBrackets } from './ip';
import { SINK_RULES } from './rules';
import { redactedSample } from './sample';

/** An outbound request whose destination has to be checked. */
interface GuardedRequest {
  agent: RaspAgent;
  request: RequestInspection | undefined;
  /** The request inputs that the host came from. */
  inputs: RequestInput[];
}

const MAX_HOST_INPUT_LENGTH = 2048;

function hostOfInput(input: RequestInput): string | null {
  if (input.host === undefined) {
    const value = input.value.trim();
    const url = value.includes('//') ? value : `http://${value}`;
    const isCandidate = value.length <= MAX_HOST_INPUT_LENGTH && URL.canParse(url, 'http://localhost');
    input.host = isCandidate ? new URL(url, 'http://localhost').hostname : null;
  }
  return input.host;
}

/**
 * Finds the request inputs that an outbound host came from: those that contain the host (`http://169.254.169.254/x`), or
 * dotted ones that the host contains (`evil.example`). `URL` normalizes hosts (`http://0x7f000001` is `127.0.0.1`), so
 * the normalized host of the input counts as well.
 */
function findHostInputs(request: RequestInspection | undefined, hostname: string): RequestInput[] {
  const host = stripBrackets(hostname).toLowerCase();
  if (!host || !request) {
    return [];
  }
  return request.inputs.filter(input => {
    const value = input.value.toLowerCase();
    return (
      value.includes(host) ||
      (value.length >= 4 && /[.:]/.test(value) && host.includes(value)) ||
      stripBrackets(hostOfInput(input) ?? '') === host
    );
  });
}

/** Returns undefined when the destination did not come from the request and the policy does not check every one. */
function guardHost(hostname: string): GuardedRequest | undefined {
  const agent = getCurrentAgent();
  const { policy } = agent;
  if (policy.modeOf(SINK_RULES.ssrfInternal) === 'off' && policy.modeOf(SINK_RULES.ssrfMetadata) === 'off') {
    return undefined;
  }
  const request = getRaspContext()?.request;
  const inputs = findHostInputs(request, hostname);
  return inputs.length || policy.ssrf === 'always' ? { agent, request, inputs } : undefined;
}

function report(guarded: GuardedRequest, kind: InternalKind, sample: string): boolean {
  const rule = kind === 'metadata' ? SINK_RULES.ssrfMetadata : SINK_RULES.ssrfInternal;
  return guarded.agent.handleSink(rule, 'http', redactedSample(sample), guarded.inputs, guarded.request);
}

function checkAddresses(guarded: GuardedRequest, hostname: string, addresses: readonly string[]): void {
  // Both kinds are tried, because one of the two rules may be off or allowlisted.
  for (const kind of ['metadata', 'internal'] as const) {
    const address = addresses.find(item => classifyIp(item) === kind);
    if (address && report(guarded, kind, `${hostname} -> ${address}`)) {
      return;
    }
  }
}

/** Checks the host of `url` and returns what is needed to check the address it resolves to. */
function guardUrl(url: string | URL, origin?: GuardedRequest): GuardedRequest | undefined {
  let pending: GuardedRequest | undefined;
  failOpen(() => {
    const text = String(url);
    const hostname =
      typeof url === 'string' ? (URL.canParse(url) ? new URL(url).hostname : hostOfUrl(url)?.host) : url.hostname;
    const guarded = hostname ? (origin ?? guardHost(hostname)) : undefined;
    if (!hostname || !guarded) {
      return;
    }
    const kind = classifyHost(hostname);
    if (kind) {
      report(guarded, kind, text);
    }
    // An internal host that was let through (monitor mode, allowlist) was reported already.
    pending = kind ? undefined : guarded;
  });
  return pending;
}

/**
 * Checks the destination of an outbound request: an internal or cloud metadata address is a detection when the host came
 * from the current request, or always with `ssrf: 'always'`. Throws a `RaspBlockedError` in block mode.
 *
 * This looks at address literals and well-known local names only. Use `lookup`, `httpRequest` or `fetch` to check the
 * address that a name resolves to as well.
 */
export function checkUrl(url: string | URL): void {
  guardUrl(url);
}

function guardLookup(
  resolve: LookupFunction,
  getGuarded: (hostname: string) => GuardedRequest | undefined,
): LookupFunction {
  return (hostname, options, callback) => {
    let guarded: GuardedRequest | undefined;
    failOpen(() => {
      guarded = getGuarded(hostname);
    });
    resolve(hostname, options, (error, address, family) => {
      try {
        if (!error && guarded) {
          const addresses = typeof address === 'string' ? [address] : address.map(item => item.address);
          const current = guarded;
          failOpen(() => checkAddresses(current, hostname, addresses));
        }
      } catch (blocked) {
        callback(blocked as Error, address, family);
        return;
      }
      callback(error, address, family);
    });
  };
}

/**
 * A `dns.lookup` that refuses internal addresses for hosts that came from the current request. Pass it as `lookup` to
 * clients that open their own connections: `new http.Agent({ lookup: rasp.lookup })`.
 *
 * Node does not look up address literals: call `checkUrl` as well.
 */
export const lookup: LookupFunction = /* @__PURE__ */ guardLookup(
  (hostname, options, callback) => dns.lookup(hostname, options, callback),
  guardHost,
);

/**
 * `http.request` or `https.request`, depending on the URL, after `checkUrl`. The resolved address is checked when the
 * connection is made, which also stops DNS rebinding. Redirects are not followed, like in `http.request`.
 */
export function httpRequest(
  url: string | URL,
  options: Omit<https.RequestOptions, 'protocol' | 'host' | 'hostname' | 'port'> = {},
  callback?: (response: http.IncomingMessage) => void,
): http.ClientRequest {
  const guarded = guardUrl(url);
  const target = new URL(url);
  const resolve: LookupFunction = options.lookup ?? ((host, opts, done) => dns.lookup(host, opts, done));
  return (target.protocol === 'https:' ? https : http).request(
    target,
    guarded ? { ...options, lookup: guardLookup(resolve, () => guarded) } : options,
    callback,
  );
}

async function checkResolvedHost(guarded: GuardedRequest, hostname: string): Promise<void> {
  if (isIP(stripBrackets(hostname))) {
    return;
  }
  const addresses = await dns.promises.lookup(hostname, { all: true }).catch(() => []);
  failOpen(() =>
    checkAddresses(
      guarded,
      hostname,
      addresses.map(item => item.address),
    ),
  );
}

const MAX_REDIRECTS = 20;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/** Returns the request that follows a redirect, as the fetch specification defines it. */
function followRedirect(from: URL, to: URL, status: number, init: RequestInit): RequestInit {
  const method = init.method?.toUpperCase() ?? 'GET';
  const headers = new Headers(init.headers);
  const next: RequestInit = { ...init, headers };
  if (((status === 301 || status === 302) && method === 'POST') || (status === 303 && !/^(?:GET|HEAD)$/.test(method))) {
    next.method = 'GET';
    next.body = undefined;
    ['content-encoding', 'content-language', 'content-location', 'content-type', 'content-length'].forEach(name =>
      headers.delete(name),
    );
  }
  if (from.origin !== to.origin) {
    ['authorization', 'proxy-authorization', 'cookie', 'host'].forEach(name => headers.delete(name));
  }
  return next;
}

/**
 * The global `fetch` after `checkUrl`. For a guarded destination, the name is resolved and checked before the request,
 * and each redirect is checked too. Limitations of the built-in `fetch`: the address is not checked again when it
 * connects (use `httpRequest` against DNS rebinding), and redirects of a `Request` object or a streamed body are not
 * checked.
 */
export async function fetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
  const isRequest = input instanceof Request;
  let guarded = guardUrl(isRequest ? input.url : input);
  const origin = guarded;
  if (!guarded) {
    return globalThis.fetch(input, init);
  }

  let url = new URL(isRequest ? input.url : input);
  await checkResolvedHost(guarded, url.hostname);
  const { body, redirect = 'follow' } = init;
  const isReplayable =
    !body ||
    typeof body === 'string' ||
    body instanceof Uint8Array ||
    body instanceof URLSearchParams ||
    body instanceof FormData ||
    body instanceof Blob;
  if (isRequest || redirect !== 'follow' || !isReplayable) {
    return globalThis.fetch(input, init);
  }

  let current: RequestInit = { ...init, redirect: 'manual' };
  for (let n = 0; ; n++) {
    const response = await globalThis.fetch(url, current);
    const location = REDIRECT_STATUSES.has(response.status) ? response.headers.get('location') : null;
    if (location === null) {
      return n ? Object.defineProperty(response, 'redirected', { value: true }) : response;
    }
    await response.body?.cancel();
    if (n >= MAX_REDIRECTS) {
      throw new TypeError('fetch failed: too many redirects');
    }
    const next = new URL(location, url);
    guarded = guardUrl(next, origin);
    if (guarded) {
      await checkResolvedHost(guarded, next.hostname);
    }
    current = followRedirect(url, next, response.status, current);
    url = next;
  }
}
