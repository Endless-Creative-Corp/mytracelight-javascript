import type { Client } from '@mytracelight/core';

/** `[start, end)` of a rule match in the normalized text. */
export type Match = [start: number, end: number];

/**
 * What happens when a rule fires:
 * - `monitor` (default) reports the detection and lets the request through,
 * - `block` also rejects the request (403), or makes the sink check throw a `RaspBlockedError`,
 * - `off` disables detection.
 */
export type RaspMode = 'off' | 'monitor' | 'block';

export type RaspCategory =
  | 'sqli'
  | 'xss'
  | 'path_traversal'
  | 'cmd_injection'
  | 'ssrf'
  | 'jndi'
  | 'template_injection'
  | 'xxe'
  | 'scanner'
  /** The use of `decoys`. */
  | 'decoy';

/** Where an input was found. */
export type RaspLocation = 'query' | 'path' | 'header' | 'cookie' | 'form' | 'json' | 'body';

export type RaspSink = 'sql' | 'exec' | 'file' | 'http';

export type RaspSeverity = 'low' | 'medium' | 'high' | 'critical';

/**
 * Which destinations the outbound HTTP checks look at: only hosts that came from the current request (`tainted`,
 * the default), or every one (`always`).
 */
export type RaspSsrfPolicy = 'tainted' | 'always';

/** One rule hit. */
export interface RaspDetection {
  rule: string;
  category: RaspCategory;
  severity: RaspSeverity;
  score: number;
  /** The input that matched. For sink detections, the request input that reached the sink, if any. */
  location?: RaspLocation;
  param: string;
  /** Redacted snippet of the payload. */
  sample: string;
  /** Set for sink detections only. */
  sink?: RaspSink;
  mode: RaspMode;
  blocked: boolean;
  method: string;
  route: string;
  clientIp: string;
  userAgent: string;
  /** Id of the reported event, which blocked clients get as `request_id`. */
  eventId: string;
}

/**
 * Suppresses detections. Every field that is set must match. An entry with only `route`, `method` and/or `ip`
 * skips the inspection of matching requests.
 */
export interface RaspAllowRule {
  /** An exact path, or a prefix when it ends with `*` (`/blog/*`). */
  route?: string;
  method?: string;
  /** A client address or CIDR (`10.0.0.0/8`). */
  ip?: string;
  /**
   * `location:name` (`json:post.body`, `query:q`, `header:referer`) or a bare name for any location.
   * A trailing `*` matches a prefix (`json:post.*`).
   */
  param?: string;
  categories?: RaspCategory[];
  rules?: string[];
  /**
   * Also applies the entry to the sink checks. By default an allowlisted parameter is not reported by request
   * inspection, but is still guarded at the sinks.
   */
  includeSinks?: boolean;
}

/** Paths and credentials that no legitimate client uses: any use of one is an attack. */
export interface RaspDecoys {
  /** Request paths (`/internal/backup`), compared without case, query and trailing slashes. */
  paths?: string[];
  /**
   * Credentials of 16 to 256 bytes, looked for in the `Authorization`, `X-Api-Key` and `X-Auth-Token` headers and in
   * query, form, JSON and cookie values.
   */
  values?: string[];
}

/** Polls modes and rules from the project's runtime protection settings. */
export interface RaspRemoteConfig {
  /** Organization slug. */
  org: string;
  /** Project slug or numeric id. */
  project: string;
  /** Time between polls. Default: 60 seconds. */
  intervalMs?: number;
  /** Authenticates the request. Default: the DSN of the current client. */
  dsn?: string;
}

export interface RaspConfig {
  /** Applies to every category without an entry in `categories`. Default: `monitor`. */
  mode?: RaspMode;
  categories?: Partial<Record<RaspCategory, RaspMode>>;
  /** Turns off single rules by id (`xss.dom_sink`). */
  disabledRules?: string[];
  allowlist?: RaspAllowRule[];
  /** How much of a body is inspected. Default: 64 KiB. A negative value disables body inspection. */
  maxBodyBytes?: number;
  /**
   * Headers that get the full rule set. Default: `referer`, `x-forwarded-host`, `x-original-url`, `x-rewrite-url`.
   * Other headers are checked for Log4Shell and Shellshock only, `user-agent` for scanners. Headers with credentials
   * are never inspected.
   */
  inspectHeaders?: string[];
  /**
   * Header with the client address (first entry), for example `X-Forwarded-For`.
   * Only set it behind a proxy that overwrites the header.
   */
  clientIpHeader?: string;
  ssrf?: RaspSsrfPolicy;
  /**
   * Hashed when the agent is created: it does not keep the plain values. At most 500 of each kind are used. Decoys set
   * on the server replace them.
   */
  decoys?: RaspDecoys;
  /** Limits the events sent, not detection or blocking. Default: 60. A negative value removes the limits. */
  reportsPerMinute?: number;
  /** Default: 20. */
  reportBurst?: number;
  /**
   * One event is sent per rule, route and parameter in this window. The next event carries the number of suppressed
   * hits. Default: 30 seconds.
   */
  dedupeWindowMs?: number;
  /** Response status of blocked requests. Default: 403. */
  blockStatus?: number;
  remote?: RaspRemoteConfig;
  /** Receives the events. Default: the current client. */
  client?: Client;
  /** Called synchronously for every detection, including the ones that are not reported because of rate limits. */
  onDetection?: (detection: RaspDetection) => void;
}
