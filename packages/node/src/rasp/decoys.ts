import { createHash } from 'node:crypto';
import type { RaspDecoys } from './types';

const MAX_DECOYS = 500;
const MIN_VALUE_BYTES = 16;
const MAX_VALUE_BYTES = 256;

/** Hex SHA-256 hashes only: the remote ones come from an endpoint that anyone with the public DSN can read. */
export interface DecoyHashes {
  paths: ReadonlySet<string>;
  values: ReadonlySet<string>;
}

function sha256(s: string): string {
  return createHash('sha256').update(s).digest('hex');
}

export function hashDecoyPath(path: string): string {
  const trimmed = (path.split('?', 1)[0] ?? '').trim();
  let end = trimmed.length;
  while (trimmed[end - 1] === '/') {
    end--;
  }
  return sha256(trimmed.slice(0, end).replace(/[A-Z]+/g, letters => letters.toLowerCase()) || '/');
}

/** Returns undefined for values that cannot be a decoy. */
export function hashDecoyValue(value: string): string | undefined {
  const trimmed = value.trim();
  const isShort = trimmed.length <= MAX_VALUE_BYTES;
  const size = isShort ? Buffer.byteLength(trimmed) : Infinity;
  return size >= MIN_VALUE_BYTES && size <= MAX_VALUE_BYTES ? sha256(trimmed) : undefined;
}

function collect(list: unknown, toHash: (item: string) => string | undefined): Set<string> {
  const hashes = new Set<string>();
  for (const item of Array.isArray(list) ? list : []) {
    const hash = typeof item === 'string' ? toHash(item) : undefined;
    if (hash && hashes.size < MAX_DECOYS) {
      hashes.add(hash);
    }
  }
  return hashes;
}

export function hashDecoys(decoys: RaspDecoys | undefined): DecoyHashes | undefined {
  return (
    decoys && {
      paths: collect(decoys.paths, path => (path.trim().startsWith('/') ? hashDecoyPath(path) : undefined)),
      values: collect(decoys.values, hashDecoyValue),
    }
  );
}

/** Reads the hashes sent by the server. Malformed parts are ignored instead of failing the whole configuration. */
export function parseRemoteDecoys(value: unknown): DecoyHashes | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return undefined;
  }
  const { paths, values } = value as Record<string, unknown>;
  const toHash = (item: string): string | undefined => (/^[0-9a-f]{64}$/i.test(item) ? item.toLowerCase() : undefined);
  return { paths: collect(paths, toHash), values: collect(values, toHash) };
}

/** Returns the credentials of a header, by its lowercase name. */
export function credentialsOf(headerName: string, value: string): string[] {
  if (headerName === 'x-api-key' || headerName === 'x-auth-token') {
    return [value];
  }
  const header = value.trim();
  const separator = header.indexOf(' ');
  if (headerName !== 'authorization' || separator < 0) {
    return [];
  }
  const credentials = header.slice(separator + 1).trim();
  switch (header.slice(0, separator).toLowerCase()) {
    case 'bearer':
      return [credentials];
    case 'basic': {
      const pair = Buffer.from(credentials, 'base64').toString('utf8');
      const colon = pair.indexOf(':');
      return colon < 0 ? [pair] : [pair.slice(0, colon), pair.slice(colon + 1)];
    }
    default:
      return [];
  }
}
