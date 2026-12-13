import type { MonitorConfig } from '@mytracelight/core';
import { debug } from '@mytracelight/core';
import { DEBUG_BUILD } from '../debug-build';
import type { CronDialect } from '../utils/cronMonitoring';
import { cronExpressionToMonitorConfig } from '../utils/cronMonitoring';

/**
 * The monitor config for a cron expression, or `undefined` if MyTraceLight would read the expression differently than the
 * scheduler runs it.
 */
export function getCronMonitorConfig(
  expression: string,
  timezone: unknown,
  dialect: CronDialect,
  isReadAlike: (expression: string) => boolean = () => true,
): MonitorConfig | undefined {
  const monitorConfig = isReadAlike(expression)
    ? cronExpressionToMonitorConfig(expression, timezone, dialect)
    : undefined;
  if (!monitorConfig) {
    DEBUG_BUILD &&
      debug.warn(
        `[Cron] Can't convert "${expression}" to a MyTraceLight schedule, sending check-ins without a monitor config.`,
      );
  }
  return monitorConfig;
}
