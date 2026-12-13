import { MyTraceLightBullMQContextManager } from './contextManager';
import { MyTraceLightBullMQMeter } from './meter';
import { MyTraceLightBullMQTracer } from './tracer';
import type { ContextManager, Meter, Telemetry, Tracer, MyTraceLightContext } from './types';

/**
 * A MyTraceLight-specific telemetry implementation for BullMQ.
 *
 * This implements BullMQ's Telemetry interface to provide automatic tracing
 * for queue operations with proper Queue Insights attributes.
 *
 * @example
 * ```javascript
 * import * as MyTraceLight from '@mytracelight/node';
 * import { Queue, Worker } from 'bullmq';
 *
 * const telemetry = new MyTraceLight.BullMQTelemetry();
 *
 * const queue = new Queue('myQueue', {
 *   connection: { host: '127.0.0.1', port: 6379 },
 *   telemetry,
 * });
 *
 * const worker = new Worker('myQueue', async (job) => {
 *   // Process job
 * }, {
 *   connection: { host: '127.0.0.1', port: 6379 },
 *   telemetry,
 * });
 * ```
 *
 * To also send BullMQ's job metrics to MyTraceLight, use `new MyTraceLight.BullMQTelemetry({ enableMetrics: true })`.
 *
 * @see https://docs.bullmq.io/guide/telemetry
 */
export class BullMQTelemetry implements Telemetry<MyTraceLightContext> {
  public tracer: Tracer<MyTraceLightContext>;
  public contextManager: ContextManager<MyTraceLightContext>;
  public meter?: Meter;

  public constructor(
    options: {
      /**
       * Sends BullMQ's job metrics, such as `messaging.bullmq.jobs.completed` and `messaging.process.duration`, to MyTraceLight. Defaults to `false`.
       */
      enableMetrics?: boolean;
    } = {},
  ) {
    this.tracer = new MyTraceLightBullMQTracer();
    this.contextManager = new MyTraceLightBullMQContextManager();

    if (options.enableMetrics) {
      this.meter = new MyTraceLightBullMQMeter();
    }
  }
}
