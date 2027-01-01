import type { DecoyHashes } from './decoys';
import { type IpRange, isInRange, parseIp, parseIpRange } from './ip';
import { CATEGORIES, type RaspRule } from './rules';
import type { RaspAllowRule, RaspCategory, RaspConfig, RaspLocation, RaspMode, RaspSsrfPolicy } from './types';

const DEFAULT_MAX_BODY_BYTES = 64 * 1024;
const DEFAULT_INSPECT_HEADERS = ['referer', 'x-forwarded-host', 'x-original-url', 'x-rewrite-url'];
const LOCATIONS: readonly string[] = [
  'query',
  'path',
  'header',
  'cookie',
  'form',
  'json',
  'body',
] satisfies RaspLocation[];

/** The parts of a request that allowlist entries match on. */
export interface RequestInfo {
  method: string;
  route: string;
  clientIp: string;
}

interface AllowEntry {
  matchesRequest: (request: RequestInfo) => boolean;
  matchesDetection: (rule: RaspRule, location: RaspLocation | undefined, param: string) => boolean;
  includeSinks: boolean;
  /** Only restricts the request: the whole request is skipped. */
  requestOnly: boolean;
}

/** Parses a mode, also from untyped input. Throws on unknown values. */
export function parseMode(value: unknown): RaspMode {
  switch (typeof value === 'string' ? value.trim().toLowerCase() : value) {
    case undefined:
    case '':
    case 'monitor':
    case 'report':
      return 'monitor';
    case 'block':
      return 'block';
    case 'off':
    case 'disabled':
      return 'off';
    default:
      throw new TypeError(`rasp: unknown mode ${JSON.stringify(value)}`);
  }
}

/** Parses an SSRF policy, also from untyped input. Throws on unknown values. */
export function parseSsrfPolicy(value: unknown): RaspSsrfPolicy {
  switch (typeof value === 'string' ? value.toLowerCase() : value) {
    case undefined:
    case '':
    case 'tainted':
      return 'tainted';
    case 'always':
      return 'always';
    default:
      throw new TypeError(`rasp: unknown ssrf policy ${JSON.stringify(value)}`);
  }
}

/** Matches a pattern that is a prefix when it ends with `*`. */
function compilePattern(pattern: string): (value: string) => boolean {
  if (pattern.endsWith('*')) {
    const prefix = pattern.slice(0, -1);
    return value => value.startsWith(prefix);
  }
  return value => value === pattern;
}

function compileRequestMatcher(rule: RaspAllowRule, range: IpRange | undefined): AllowEntry['matchesRequest'] {
  const method = rule.method?.toUpperCase();
  const matchesRoute = rule.route ? compilePattern(rule.route) : undefined;
  return request => {
    if ((method && request.method.toUpperCase() !== method) || (matchesRoute && !matchesRoute(request.route))) {
      return false;
    }
    const ip = range && parseIp(request.clientIp);
    return !range || (!!ip && isInRange(ip, range));
  };
}

function compileDetectionMatcher(allow: RaspAllowRule): AllowEntry['matchesDetection'] {
  const { categories, rules } = allow;
  let param = allow.param?.toLowerCase() || '';
  let location: string | undefined;
  const separator = param.indexOf(':');
  if (separator > 0 && LOCATIONS.includes(param.slice(0, separator))) {
    location = param.slice(0, separator);
    param = param.slice(separator + 1);
  }
  const matchesParam = allow.param ? compilePattern(param) : undefined;
  return (rule, detectedLocation, detectedParam) =>
    (!categories?.length || categories.includes(rule.category)) &&
    (!rules?.length || rules.includes(rule.id)) &&
    (!location || location === detectedLocation) &&
    (!matchesParam || matchesParam(detectedParam.toLowerCase()));
}

function compileAllowRule(allow: RaspAllowRule): AllowEntry[] {
  const range = allow.ip ? parseIpRange(allow.ip) : undefined;
  if (allow.ip && !range) {
    // Ignoring only the malformed address would widen the entry to every client.
    return [];
  }
  return [
    {
      matchesRequest: compileRequestMatcher(allow, range),
      matchesDetection: compileDetectionMatcher(allow),
      includeSinks: !!allow.includeSinks,
      requestOnly: !allow.param && !allow.categories?.length && !allow.rules?.length,
    },
  ];
}

/** The compiled, immutable effective configuration. */
export class RaspPolicy {
  public readonly allOff: boolean;
  public readonly maxBodyBytes: number;
  public readonly inspectHeaders: ReadonlySet<string>;
  public readonly clientIpHeader: string | undefined;
  public readonly ssrf: RaspSsrfPolicy;
  public readonly blockStatus: number;
  /** Undefined when there is nothing to check. */
  public readonly decoys: DecoyHashes | undefined;
  private readonly _modes: ReadonlyMap<RaspCategory, RaspMode>;
  private readonly _disabledRules: ReadonlySet<string>;
  private readonly _allowlist: readonly AllowEntry[];

  /** `decoys` replaces `config.decoys`, which is not read. */
  public constructor(config: RaspConfig, decoys?: DecoyHashes) {
    this._modes = new Map(
      CATEGORIES.map(category => [category, parseMode(config.categories?.[category] ?? config.mode)]),
    );
    const hasDecoys = !!decoys && decoys.paths.size + decoys.values.size > 0 && this._modes.get('decoy') !== 'off';
    this.decoys = hasDecoys ? decoys : undefined;
    this.allOff = !hasDecoys && CATEGORIES.every(name => name === 'decoy' || this._modes.get(name) === 'off');
    this.maxBodyBytes = config.maxBodyBytes || DEFAULT_MAX_BODY_BYTES;
    this.inspectHeaders = new Set((config.inspectHeaders ?? DEFAULT_INSPECT_HEADERS).map(name => name.toLowerCase()));
    this.clientIpHeader = config.clientIpHeader?.toLowerCase();
    this.ssrf = parseSsrfPolicy(config.ssrf);
    this.blockStatus = config.blockStatus || 403;
    this._disabledRules = new Set(config.disabledRules);
    this._allowlist = (config.allowlist ?? []).flatMap(compileAllowRule);
  }

  public modeOf(rule: RaspRule): RaspMode {
    return this._disabledRules.has(rule.id) ? 'off' : (this._modes.get(rule.category) ?? 'off');
  }

  /** Whether an allowlist entry without parameter, category or rule exempts the request. */
  public skipsRequest(request: RequestInfo): boolean {
    return this._allowlist.some(entry => entry.requestOnly && entry.matchesRequest(request));
  }

  public allowsInput(rule: RaspRule, location: RaspLocation, param: string, request: RequestInfo): boolean {
    return this._allowlist.some(
      entry => !entry.requestOnly && entry.matchesRequest(request) && entry.matchesDetection(rule, location, param),
    );
  }

  public allowsSink(
    rule: RaspRule,
    location: RaspLocation | undefined,
    param: string,
    request: RequestInfo | undefined,
  ): boolean {
    return this._allowlist.some(
      entry =>
        entry.includeSinks &&
        entry.matchesRequest(request ?? { method: '', route: '', clientIp: '' }) &&
        entry.matchesDetection(rule, location, param),
    );
  }
}
