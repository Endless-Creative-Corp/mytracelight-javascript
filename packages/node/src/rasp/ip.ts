import { isIP } from 'node:net';

/** Bytes of an address: 4 for IPv4, 16 for IPv6. */
export type IpBytes = readonly number[];

function parseIpv4(s: string): number[] {
  return s.split('.').map(Number);
}

function parseIpv6(s: string): number[] {
  let address = s;
  const lastColon = s.lastIndexOf(':');
  if (s.includes('.')) {
    const [a = 0, b = 0, c = 0, d = 0] = parseIpv4(s.slice(lastColon + 1));
    address = `${s.slice(0, lastColon + 1)}${(a * 256 + b).toString(16)}:${(c * 256 + d).toString(16)}`;
  }
  const [head = '', tail] = address.split('::');
  const groups = (part: string | undefined): string[] => (part ? part.split(':') : []);
  const start = groups(head);
  const end = groups(tail);
  const zeros = new Array<string>(Math.max(8 - start.length - end.length, 0)).fill('0');
  return [...start, ...zeros, ...end].flatMap(group => {
    const value = parseInt(group, 16);
    return [Math.floor(value / 256), value % 256];
  });
}

function startsWithBytes(ip: IpBytes, prefix: IpBytes): boolean {
  return prefix.every((byte, i) => ip[i] === byte);
}

const IPV4_MAPPED = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xff];

/** Parses an address literal. IPv4-mapped IPv6 addresses become IPv4, and a zone is dropped. */
export function parseIp(literal: string): IpBytes | undefined {
  const s = literal.split('%', 1)[0] ?? '';
  switch (isIP(s)) {
    case 4:
      return parseIpv4(s);
    case 6: {
      const ip = parseIpv6(s);
      return startsWithBytes(ip, IPV4_MAPPED) ? ip.slice(12) : ip;
    }
    default:
      return undefined;
  }
}

export function formatIp(literal: string | undefined): string {
  const s = literal?.split('%', 1)[0] ?? '';
  const ip = parseIp(s);
  return ip?.length === 4 ? ip.join('.') : ip ? s.toLowerCase() : '';
}

export interface IpRange {
  ip: IpBytes;
  bits: number;
}

/** Parses an address or a CIDR range. */
export function parseIpRange(s: string): IpRange | undefined {
  const [address = '', prefix] = s.trim().split('/', 2);
  const ip = parseIp(address);
  if (!ip) {
    return undefined;
  }
  if (prefix === undefined) {
    return { ip, bits: ip.length * 8 };
  }
  const bits = Number(prefix) - (ip.length === 4 && address.includes(':') ? 96 : 0);
  return /^\d{1,3}$/.test(prefix) && bits >= 0 && bits <= ip.length * 8 ? { ip, bits } : undefined;
}

export function isInRange(ip: IpBytes, range: IpRange): boolean {
  if (ip.length !== range.ip.length) {
    return false;
  }
  const bytes = Math.floor(range.bits / 8);
  if (!startsWithBytes(ip, range.ip.slice(0, bytes))) {
    return false;
  }
  const divisor = 2 ** (8 - (range.bits % 8));
  return (
    range.bits % 8 === 0 || Math.floor((ip[bytes] ?? 0) / divisor) === Math.floor((range.ip[bytes] ?? 0) / divisor)
  );
}

function ranges(...list: string[]): IpRange[] {
  return list.flatMap(s => parseIpRange(s) ?? []);
}

const INTERNAL_RANGES = ranges(
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.0.0.0/24',
  '192.168.0.0/16',
  '198.18.0.0/15',
  '224.0.0.0/24',
  '::/128',
  '::1/128',
  'fc00::/7',
  'fe80::/10',
  'ff01::/16',
  'ff02::/16',
);
const NAT64 = ranges('64:ff9b::/96');
const METADATA_ADDRESSES = ranges('169.254.169.254', '169.254.170.2', '100.100.100.200', 'fd00:ec2::254');

/** `metadata` for cloud metadata endpoints, `internal` for other addresses that are not public. */
export type InternalKind = 'internal' | 'metadata';

function classifyIpBytes(address: IpBytes): InternalKind | undefined {
  const ip = NAT64.some(range => isInRange(address, range)) ? address.slice(12) : address;
  if (METADATA_ADDRESSES.some(range => isInRange(ip, range))) {
    return 'metadata';
  }
  return INTERNAL_RANGES.some(range => isInRange(ip, range)) ? 'internal' : undefined;
}

export function classifyIp(literal: string): InternalKind | undefined {
  const ip = parseIp(literal);
  return ip && classifyIpBytes(ip);
}

function parseLooseIpPart(part: string): number {
  if (/^0x[0-9a-f]{1,10}$/i.test(part)) {
    return parseInt(part, 16);
  }
  if (/^0[0-7]{0,11}$/.test(part)) {
    return parseInt(part, 8);
  }
  return /^[1-9][0-9]{0,11}$/.test(part) ? Number(part) : NaN;
}

/** Parses the IPv4 forms that `inet_aton` accepts: 2130706433, 0x7f000001, 0177.0.0.1, 127.1. */
function parseLooseIpv4(host: string): IpBytes | undefined {
  const parts = host.split('.', 5).map(parseLooseIpPart);
  const last = parts.pop() ?? NaN;
  // The last part fills the remaining bytes. Comparisons with NaN are false, which rejects malformed parts.
  const lastBytes = 4 - parts.length;
  if (lastBytes < 1 || !parts.every(part => part <= 0xff) || !(last < 256 ** lastBytes)) {
    return undefined;
  }
  const tail = Array.from({ length: lastBytes }, (_, i) => Math.floor(last / 256 ** (lastBytes - 1 - i)) % 256);
  return [...parts, ...tail];
}

const METADATA_NAMES = ['metadata.google.internal', 'metadata', 'instance-data', 'instance-data.ec2.internal'];
const LOCAL_NAMES = ['localhost', 'localhost.localdomain', 'ip6-localhost', 'ip6-loopback'];
const LOCAL_SUFFIXES = ['.localhost', '.internal', '.local'];

export function stripBrackets(host: string): string {
  return host.startsWith('[') ? host.slice(1).split(']', 1)[0] || '' : host;
}

/** Classifies a host name or an address literal. Undefined for public hosts. */
export function classifyHost(hostname: string): InternalKind | undefined {
  const host = stripBrackets(hostname).replace(/\.$/, '').toLowerCase();
  if (METADATA_NAMES.includes(host)) {
    return 'metadata';
  }
  if (LOCAL_NAMES.includes(host) || LOCAL_SUFFIXES.some(suffix => host.endsWith(suffix))) {
    return 'internal';
  }
  const ip = parseIp(host) ?? parseLooseIpv4(host);
  return ip && classifyIpBytes(ip);
}

const MAX_URL_LENGTH = 8192;

/**
 * Returns the host, as written, of a value that is a single absolute or scheme-relative URL, and where the authority
 * ends. `URL` is not used because it normalizes the host and rejects URLs that other clients accept.
 */
export function hostOfUrl(value: string): { host: string; end: number } | undefined {
  const url = value.slice(0, MAX_URL_LENGTH).trimEnd();
  const match = /^(?:[a-z0-9+.-]{1,12}:)?\/\/([^/?#\\\s]+)/i.exec(url);
  if (!match?.[1] || /\s/.test(url)) {
    return undefined;
  }
  const authority = match[1].slice(match[1].lastIndexOf('@') + 1);
  const hasPort = !authority.startsWith('[') && authority.split(':', 3).length === 2;
  const host = hasPort ? authority.slice(0, authority.indexOf(':')) : stripBrackets(authority);
  return host ? { host, end: match[0].length } : undefined;
}
