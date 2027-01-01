import type { RaspConfig } from './types';

interface DedupeEntry {
  until: number;
  suppressed: number;
}

const SWEEP_SIZE = 4096;
const MAX_SIZE = 16384;

/** Bounds the events sent: one per key in the dedupe window, and a token bucket overall. */
export class ReportLimiter {
  private readonly _perMs: number;
  private readonly _burst: number;
  private readonly _windowMs: number;
  private readonly _seen: Map<string, DedupeEntry>;
  private _tokens: number;
  private _last: number | undefined;

  public constructor(config: Pick<RaspConfig, 'reportsPerMinute' | 'reportBurst' | 'dedupeWindowMs'>) {
    this._perMs = (config.reportsPerMinute || 60) / 60_000;
    this._burst = config.reportBurst || 20;
    this._windowMs = config.dedupeWindowMs || 30_000;
    this._tokens = this._burst;
    this._seen = new Map();
  }

  /**
   * Returns the number of hits suppressed since the last event of `key`, or undefined when nothing may be sent.
   * With `isUnlimited`, only the dedupe window applies.
   */
  public take(key: string, now: number, isUnlimited: boolean = false): number | undefined {
    if (this._perMs < 0) {
      return 0;
    }
    if (this._last !== undefined) {
      this._tokens = Math.min(this._burst, this._tokens + Math.max(now - this._last, 0) * this._perMs);
    }
    this._last = now;

    const entry = this._entry(key, now);
    if (now < entry.until || (!isUnlimited && this._tokens < 1)) {
      entry.suppressed++;
      return undefined;
    }
    if (!isUnlimited) {
      this._tokens--;
    }
    const { suppressed } = entry;
    entry.until = now + this._windowMs;
    entry.suppressed = 0;
    return suppressed;
  }

  private _entry(key: string, now: number): DedupeEntry {
    const existing = this._seen.get(key);
    if (existing) {
      return existing;
    }
    // Keys contain request data: without a bound, an attacker could grow the map.
    if (this._seen.size >= MAX_SIZE) {
      this._seen.clear();
    } else if (this._seen.size >= SWEEP_SIZE && this._seen.size % 256 === 0) {
      for (const [k, entry] of this._seen) {
        if (now > entry.until) {
          this._seen.delete(k);
        }
      }
    }
    const entry = { until: 0, suppressed: 0 };
    this._seen.set(key, entry);
    return entry;
  }
}
