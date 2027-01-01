import type { Client, Event } from '@mytracelight/core';
import {
  getActiveSpan,
  getClient,
  getCurrentScope,
  getDefaultIsolationScope,
  getIsolationScope,
} from '@mytracelight/core';
import type { RaspDetection } from './types';

const REPORTED_TAG = 'mytracelight.rasp.reported';

/**
 * Tags the request's transaction, so that the server's own attack scanner skips a request that was already reported.
 */
export function markRequestAsReported(): void {
  const scope = getIsolationScope();
  // Without request isolation the tag would stick to every later event of the process.
  if (scope !== getDefaultIsolationScope()) {
    scope.setTag(REPORTED_TAG, '1');
  }
}

export function reportDetection(client: Client | undefined, detection: RaspDetection, suppressed: number): void {
  const target = client ?? getClient();
  let scope = getCurrentScope();
  if (detection.category === 'decoy') {
    // The request data that the SDK adds to events may contain the decoy credential.
    scope = scope.clone();
    scope.addEventProcessor(event => ({ ...event, request: { method: detection.method, url: detection.route } }));
  }
  target?.captureEvent(createEvent(detection, suppressed), undefined, scope);
}

function createEvent(detection: RaspDetection, suppressed: number): Event {
  const { rule, category, severity, score, blocked, mode, location, param, sample, sink, route, method } = detection;
  const { clientIp, userAgent, eventId } = detection;
  const span = getActiveSpan()?.spanContext();

  return {
    event_id: eventId,
    level: 'warning',
    logger: 'mytracelight.rasp',
    // With the id, because the dedupe integration drops consecutive events with the same message.
    message: `RASP ${blocked ? 'blocked' : 'detected'} ${rule} in ${sink || location} (${eventId})`,
    ...(route && { transaction: `${method} ${route}`, request: { method, url: route } }),
    fingerprint: ['mytracelight-rasp', rule, route],
    tags: {
      'mytracelight.rasp': '1',
      'rasp.rule': rule,
      'rasp.category': category,
      'rasp.blocked': String(blocked),
      ...(sink && { 'rasp.sink': sink }),
    },
    ...(clientIp && { user: { ip_address: clientIp } }),
    contexts: {
      rasp: {
        rule,
        category,
        severity,
        score,
        blocked,
        mode,
        location: location ?? '',
        param,
        sample,
        sink: sink ?? '',
        route,
        method,
        client_ip: clientIp,
        user_agent: userAgent,
        suppressed,
        ...(span && { trace_id: span.traceId, span_id: span.spanId }),
      },
    },
  };
}
