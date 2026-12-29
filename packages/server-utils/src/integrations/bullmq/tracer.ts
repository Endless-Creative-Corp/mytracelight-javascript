import {
  MESSAGING_SYSTEM,
  MYTRACELIGHT_LINK_TYPE,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { QUEUE, QUEUE_PROCESS, QUEUE_PUBLISH } from '@mytracelight/conventions/op';
import type { SpanAttributes } from '@mytracelight/core';
import { getCurrentScope, startInactiveSpan, startNewTrace } from '@mytracelight/core';
import { MyTraceLightBullMQSpan, toMyTraceLightAttributes } from './span';
import type { SpanOptions, TelemetrySpan, Tracer, MyTraceLightContext } from './types';

// BullMQ span names follow OTel messaging semconv: "{operation} {destination}"
// e.g. "add myQueue", "addBulk myQueue", "process myQueue", "addFlow myQueue"
const PRODUCER_OPERATIONS = new Set(['add', 'addbulk', 'addflow', 'addbulkflows']);
const CONSUMER_OPERATIONS = new Set(['process']);

function getOperation(name: string): string {
  // oxlint-disable-next-line typescript/no-non-null-assertion -- `split` always returns at least one item
  return name.split(' ')[0]!.toLowerCase();
}

function getOpFromSpanName(name: string): string {
  const operation = getOperation(name);

  if (CONSUMER_OPERATIONS.has(operation)) {
    return QUEUE_PROCESS;
  }

  if (PRODUCER_OPERATIONS.has(operation)) {
    return QUEUE_PUBLISH;
  }

  return QUEUE;
}

function getOriginFromSpanName(name: string): string {
  const operation = getOperation(name);

  if (CONSUMER_OPERATIONS.has(operation)) {
    return 'auto.queue.bullmq.consumer';
  }

  if (PRODUCER_OPERATIONS.has(operation)) {
    return 'auto.queue.bullmq.producer';
  }

  return 'auto.queue.bullmq';
}

export class MyTraceLightBullMQTracer implements Tracer<MyTraceLightContext> {
  public startSpan(name: string, options?: SpanOptions, context?: MyTraceLightContext): TelemetrySpan {
    const op = getOpFromSpanName(name);
    const origin = getOriginFromSpanName(name);

    const attributes: SpanAttributes = {
      [MYTRACELIGHT_OP]: op,
      [MYTRACELIGHT_ORIGIN]: origin,
      [MESSAGING_SYSTEM]: 'bullmq',
      ...(options?.attributes && toMyTraceLightAttributes(options.attributes)),
    };

    // Internal operations such as `moveStalledJobsToWait` run on timers. Without a parent, each tick would start a new root span.
    const span =
      op === QUEUE_PROCESS
        ? startNewTrace(() => startInactiveSpan({ name, attributes }))
        : startInactiveSpan({ name, attributes, onlyIfParent: op === QUEUE });

    if (context?.producerSpanContext) {
      const producerSpanCtx = {
        traceId: context.producerSpanContext.traceId,
        spanId: context.producerSpanContext.spanId,
        traceFlags: context.producerSpanContext.sampled ? 1 : 0,
      };

      span.addLink({
        context: producerSpanCtx,
        attributes: {
          [MYTRACELIGHT_LINK_TYPE]: 'message_origin',
        },
      });
    }

    return new MyTraceLightBullMQSpan(span, getCurrentScope());
  }
}
