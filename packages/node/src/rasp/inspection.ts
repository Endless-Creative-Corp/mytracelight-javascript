import { credentialsOf, hashDecoyPath, hashDecoyValue } from './decoys';
import { percentDecode, isPlain, normalizedForms } from './normalize';
import { resolveLookups } from './detectMisc';
import type { RaspPolicy, RequestInfo } from './policy';
import { DECOY_RULES, INPUT_RULES, type InputRule, type RaspRule } from './rules';
import { redactedSample } from './sample';
import type { RaspLocation } from './types';

/** A request value kept for the sink checks. */
export interface RequestInput {
  location: RaspLocation;
  name: string;
  value: string;
  /** Host of the value when it is a URL or a host, as normalized by `URL`. Computed on first use. */
  host?: string | null;
}

export interface Hit {
  rule: RaspRule;
  location: RaspLocation;
  param: string;
  sample: string;
  /** Set for decoy hits, see `RaspAgent.handleInput`. */
  decoyKey?: string;
}

type FieldKind = 'input' | 'header' | 'userAgent';

const CREDENTIAL_HEADERS = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'x-api-key',
  'x-auth-token',
  'x-csrf-token',
  'x-xsrf-token',
]);

const MAX_HITS = 8;
const MAX_DECOY_CHECKS = 200;
const DECOY_LOCATIONS: readonly RaspLocation[] = ['query', 'form', 'json', 'cookie'];

function applies(rule: InputRule, kind: FieldKind): boolean {
  return rule.scope === 'anyHeader' || (rule.scope === 'input' ? kind === 'input' : kind === 'userAgent');
}

/** Inspects one HTTP request and holds its inputs for the sink checks. */
export class RequestInspection implements RequestInfo {
  public readonly inputs: RequestInput[] = [];
  public userAgent: string = '';
  public bodyInspected: boolean = false;
  private _hits: Hit[] = [];
  private readonly _seenRules: Set<RaspRule> = new Set();
  private _decoyChecks: number = 0;

  public constructor(
    public readonly policy: RaspPolicy,
    public readonly method: string,
    public readonly route: string,
    public readonly clientIp: string,
  ) {}

  /** Checks whether the request path is a decoy. */
  public checkDecoyPath(): void {
    const paths = this.policy.decoys?.paths;
    if (paths?.size) {
      const hash = [this.route, percentDecode(this.route)].map(hashDecoyPath).find(item => paths.has(item));
      if (hash) {
        this._addDecoyHit(DECOY_RULES.path, 'path', 'path', redactedSample(this.route), hash);
      }
    }
  }

  /** Returns the hits since the last call. */
  public takeHits(): Hit[] {
    const hits = this._hits;
    this._hits = [];
    return hits;
  }

  /** Inspects a decoded value and keeps it for the sink checks. */
  public inspectValue(location: RaspLocation, name: string, value: string): void {
    const isDecoy = this._isDecoyInput(location, name, value);
    if (!isPlain(value)) {
      this._keep(location, name, value);
      // The samples of other rules would show the decoy.
      if (!isDecoy) {
        this._scan(location, name, value, 'input');
      }
    }
  }

  /** Inspects the raw (percent-encoded) request path and keeps its segments for the sink checks. */
  public inspectPath(rawPath: string): void {
    for (const segment of rawPath.split('/')) {
      if (!isPlain(segment)) {
        this._keep('path', 'path', percentDecode(segment));
      }
    }
    if (!isPlain(rawPath.replace(/\//g, ''))) {
      this._scan('path', 'path', rawPath, 'input');
    }
  }

  /** Inspects a raw query string or an urlencoded body. */
  public inspectPairs(location: RaspLocation, raw: string): void {
    for (const pair of raw.split('&')) {
      const separator = pair.indexOf('=');
      const name = percentDecode(separator < 0 ? pair : pair.slice(0, separator), true);
      if (separator >= 0) {
        this.inspectValue(location, name, percentDecode(pair.slice(separator + 1), true));
      }
      this.inspectName(location, name);
    }
  }

  /** Finds payloads in parameter names (`?<script>=1`). */
  public inspectName(location: RaspLocation, name: string): void {
    if (!isPlain(name)) {
      this._scan(location, name, name, 'input');
    }
  }

  public inspectHeader(headerName: string, value: string): void {
    const name = headerName.toLowerCase();
    if (!value) {
      return;
    }
    if (CREDENTIAL_HEADERS.has(name)) {
      // Credentials are only hashed, never kept or scanned.
      if (this.policy.decoys?.values.size) {
        credentialsOf(name, value).forEach(credential => this._matchDecoyValue('header', name, credential));
      }
      return;
    }
    if (name === 'user-agent') {
      this.userAgent = value;
      this._keep('header', name, value);
      this._scan('header', name, value, 'userAgent');
    } else if (this.policy.inspectHeaders.has(name)) {
      this.inspectValue('header', name, value);
    } else if (value.includes('${') || value.includes('()')) {
      // Other headers: only the payloads that target the server itself (Log4Shell, Shellshock).
      this._scan('header', name, value, 'header');
    }
  }

  public inspectCookies(header: string): void {
    for (const cookie of header.split(';')) {
      const separator = cookie.indexOf('=');
      const name = cookie.slice(0, Math.max(separator, 0)).trim();
      const value = separator < 0 ? '' : cookie.slice(separator + 1).trim();
      const decoded = percentDecode(value);
      if (decoded !== value) {
        // Cookie parsers for Node decode the value; an application that reads the header sees the raw one.
        this._keep('cookie', name, decoded);
        if (this._isDecoyInput('cookie', name, decoded)) {
          continue;
        }
      }
      this.inspectValue('cookie', name, value);
    }
  }

  private _isDecoyInput(location: RaspLocation, name: string, value: string): boolean {
    if (
      !this.policy.decoys?.values.size ||
      !DECOY_LOCATIONS.includes(location) ||
      this._decoyChecks >= MAX_DECOY_CHECKS
    ) {
      return false;
    }
    return this._matchDecoyValue(location, name, value);
  }

  private _matchDecoyValue(location: RaspLocation, name: string, value: string): boolean {
    const hash = hashDecoyValue(value);
    if (!hash) {
      return false;
    }
    this._decoyChecks++;
    return (
      !!this.policy.decoys?.values.has(hash) &&
      this._addDecoyHit(DECOY_RULES.credential, location, name, '[decoy credential]', hash)
    );
  }

  /**
   * Records a hit unless the rule is off or allowlisted, and returns whether the rule applies. `MAX_HITS` does not
   * count: otherwise noise in the request could hide the decoy.
   */
  private _addDecoyHit(rule: RaspRule, location: RaspLocation, param: string, sample: string, hash: string): boolean {
    if (this.policy.modeOf(rule) === 'off' || this.policy.allowsInput(rule, location, param, this)) {
      return false;
    }
    if (!this._seenRules.has(rule)) {
      this._seenRules.add(rule);
      // Deduplicated per decoy, not per route: these events bypass the rate limit, and the client chooses the route.
      this._hits.push({ rule, location, param, sample, decoyKey: `${rule.id}|${hash}` });
    }
    return true;
  }

  private _keep(location: RaspLocation, name: string, value: string): void {
    this.inputs.push({ location, name, value });
  }

  private _scan(location: RaspLocation, name: string, value: string, kind: FieldKind): void {
    if (this._hits.length >= MAX_HITS) {
      return;
    }
    const forms = normalizedForms(value);
    for (const rule of INPUT_RULES) {
      if (!applies(rule, kind) || this._seenRules.has(rule) || this.policy.modeOf(rule) === 'off') {
        continue;
      }
      for (const text of forms) {
        const subject = rule.category === 'jndi' && text.includes('${') ? resolveLookups(text) : text;
        const match = rule.detect(subject);
        if (match) {
          if (!this.policy.allowsInput(rule, location, name, this)) {
            this._seenRules.add(rule);
            this._hits.push({ rule, location, param: name, sample: redactedSample(subject, ...match) });
          }
          break;
        }
      }
    }
  }
}
