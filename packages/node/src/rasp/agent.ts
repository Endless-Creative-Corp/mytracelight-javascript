import { _INTERNAL_safeDateNow, debug, uuid4 } from '@mytracelight/core';
import { DEBUG_BUILD } from '../debug-build';
import { getRaspContext } from './context';
import { type DecoyHashes, hashDecoys } from './decoys';
import { RaspBlockedError } from './error';
import { failOpen } from './failOpen';
import type { RequestInput, RequestInspection } from './inspection';
import { ReportLimiter } from './limiter';
import { RaspPolicy } from './policy';
import { fetchRemoteSettings, mergeRemoteSettings, type RemoteSettings } from './remote';
import { markRequestAsReported, reportDetection } from './report';
import type { RaspRule } from './rules';
import type { RaspConfig, RaspDetection, RaspLocation, RaspSink } from './types';

const DEFAULT_POLL_INTERVAL_MS = 60_000;

interface DetectionSource {
  location?: RaspLocation;
  param: string;
  sample: string;
  sink?: RaspSink;
}

/** Holds the effective configuration and reports detections. */
export class RaspAgent {
  /** Without `decoys`: only their hashes are kept. */
  private _local: RaspConfig;
  private _localDecoys: DecoyHashes | undefined;
  private _remote: RemoteSettings | undefined;
  private _policy: RaspPolicy;
  private _limiter: ReportLimiter;
  private _pollTimer: NodeJS.Timeout | undefined;

  /** Starts to poll the server when `config.remote` is set: call `close` to stop. */
  public constructor(config: RaspConfig = {}) {
    const { decoys, ...local } = config;
    this._local = local;
    this._localDecoys = hashDecoys(decoys);
    this._policy = new RaspPolicy(local, this._localDecoys);
    this._limiter = new ReportLimiter(config);
    if (config.remote) {
      this._pollTimer = setInterval(() => this._poll(), config.remote.intervalMs || DEFAULT_POLL_INTERVAL_MS);
      this._pollTimer.unref();
      this._poll();
    }
  }

  /** The compiled configuration, with the remote settings applied. */
  public get policy(): RaspPolicy {
    return this._policy;
  }

  /** Stops the polling of the remote configuration. */
  public close(): void {
    clearInterval(this._pollTimer);
    this._pollTimer = undefined;
  }

  /** Replaces the local configuration. Remote settings still apply, and polling is not started or stopped. */
  public update(config: RaspConfig): void {
    const { decoys, ...local } = config;
    const localDecoys = hashDecoys(decoys);
    this._policy = new RaspPolicy(
      this._remote ? mergeRemoteSettings(local, this._remote) : local,
      this._remote?.decoys ?? localDecoys,
    );
    this._limiter = new ReportLimiter(local);
    this._local = local;
    this._localDecoys = localDecoys;
  }

  /**
   * Fetches the remote configuration once. When this fails, the promise rejects and the current configuration (the
   * local one, or the last remote one received) stays in effect.
   */
  public refresh(): Promise<void> {
    return this._refresh(false);
  }

  /**
   * Reports a detection of request inspection. `decoyKey` is set for decoy hits: it replaces the deduplication key, and
   * the report does not count against the rate limit.
   * @returns the detection, whose `blocked` field tells whether to reject the request
   */
  public handleInput(
    rule: RaspRule,
    source: DetectionSource,
    request: RequestInspection,
    decoyKey?: string,
  ): RaspDetection {
    return this._handle(rule, source, request, decoyKey);
  }

  /**
   * Reports a detection of a sink check, unless the rule is off or every one of `inputs` is allowlisted. Without inputs,
   * the value did not come from the request. Throws in block mode.
   * @returns whether a detection was reported. If not, the caller must go on with the other inputs.
   */
  public handleSink(
    rule: RaspRule,
    sink: RaspSink,
    sample: string,
    inputs: ReadonlyArray<Pick<RequestInput, 'location' | 'name'>>,
    request: RequestInspection | undefined,
  ): boolean {
    if (this._policy.modeOf(rule) === 'off') {
      return false;
    }
    const sources: Array<Pick<DetectionSource, 'location' | 'param'>> = inputs.length
      ? inputs.map(({ location, name }) => ({ location, param: name }))
      : [{ param: '' }];
    const source = sources.find(({ location, param }) => !this._policy.allowsSink(rule, location, param, request));
    if (!source) {
      return false;
    }
    const detection = this._handle(rule, { ...source, sample, sink }, request);
    if (detection.blocked) {
      throw new RaspBlockedError(detection, this._policy.blockStatus);
    }
    return true;
  }

  private _handle(
    rule: RaspRule,
    source: DetectionSource,
    request: RequestInspection | undefined,
    decoyKey?: string,
  ): RaspDetection {
    const { id, category, severity, score } = rule;
    const mode = this._policy.modeOf(rule);
    const detection: RaspDetection = {
      rule: id,
      category,
      severity,
      score,
      ...source,
      mode,
      blocked: mode === 'block',
      method: request?.method ?? '',
      route: request?.route ?? '',
      clientIp: request?.clientIp ?? '',
      userAgent: request?.userAgent ?? '',
      eventId: uuid4(),
    };
    // Reporting must not decide about blocking: each step may fail on its own.
    failOpen(markRequestAsReported);
    failOpen(() => this._local.onDetection?.(detection));
    failOpen(() => {
      const key = decoyKey ?? `${id}|${detection.route}|${detection.param}`;
      const suppressed = this._limiter.take(key, _INTERNAL_safeDateNow(), decoyKey !== undefined);
      if (suppressed !== undefined) {
        reportDetection(this._local.client, detection, suppressed);
      }
    });
    return detection;
  }

  private async _refresh(background: boolean): Promise<void> {
    const { remote } = this._local;
    if (!remote) {
      throw new Error('rasp: no remote configuration');
    }
    const settings = await fetchRemoteSettings(this._local, remote, background);
    this._policy = new RaspPolicy(mergeRemoteSettings(this._local, settings), settings.decoys ?? this._localDecoys);
    this._remote = settings;
  }

  private _poll(): void {
    this._refresh(true).catch(error => {
      DEBUG_BUILD && debug.warn('[RASP] Could not fetch the remote configuration:', error);
    });
  }
}

let defaultAgent: RaspAgent | undefined;

/**
 * Creates the default agent, which the middlewares and sink checks use. A previous default agent is closed.
 *
 * Call it after `MyTraceLight.init()`.
 */
export function init(config: RaspConfig = {}): RaspAgent {
  const agent = new RaspAgent(config);
  defaultAgent?.close();
  defaultAgent = agent;
  return agent;
}

/** Returns the default agent. Without `init`, it monitors every category. */
export function getDefaultAgent(): RaspAgent {
  return (defaultAgent ??= new RaspAgent());
}

/** The agent of the current request, or else the default agent. */
export function getCurrentAgent(): RaspAgent {
  return getRaspContext()?.agent ?? getDefaultAgent();
}
