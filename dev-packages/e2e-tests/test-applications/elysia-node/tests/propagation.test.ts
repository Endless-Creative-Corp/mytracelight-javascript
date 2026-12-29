import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { waitForStreamedSpan, getSpanOp } from '@mytracelight-internal/test-utils';

test('Includes mytracelight-trace and baggage in response headers', async ({ baseURL }) => {
  const response = await fetch(`${baseURL}/test-success`);

  const mytracelightTrace = response.headers.get('mytracelight-trace');
  const baggage = response.headers.get('baggage');

  expect(mytracelightTrace).toMatch(/[a-f0-9]{32}-[a-f0-9]{16}-[01]/);
  expect(baggage).toContain('mytracelight-environment=qa');
  expect(baggage).toContain('mytracelight-trace_id=');
});

// Bun's native fetch does not emit undici diagnostics channels,
// so the nativeNodeFetchIntegration cannot inject mytracelight-trace/baggage headers.
// These tests document the desired behavior and will pass once Bun adds support
// for undici diagnostics channels or an alternative propagation mechanism is added.

test.fixme('Propagates trace for outgoing fetch requests', async ({ baseURL }) => {
  const id = randomUUID();

  const inboundSegmentPromise = waitForStreamedSpan('elysia-node', segmentEvent => {
    if (!segmentEvent.is_segment) return false;
    return getSpanOp(segmentEvent!) === 'http.server' && segmentEvent.name === 'GET /test-inbound-headers/:id';
  });

  const outboundSegmentPromise = waitForStreamedSpan('elysia-node', segmentEvent => {
    if (!segmentEvent.is_segment) return false;
    return getSpanOp(segmentEvent!) === 'http.server' && segmentEvent.name === 'GET /test-outgoing-fetch/:id';
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch/${id}`);
  const data = await response.json();

  const inboundSegment = await inboundSegmentPromise;
  const outboundSegment = await outboundSegmentPromise;

  const traceId = outboundSegment?.trace_id;
  expect(traceId).toEqual(expect.any(String));

  // Verify mytracelight-trace header was propagated to the inbound request
  const inboundHeaderMyTraceLightTrace = data.headers?.['mytracelight-trace'];
  const inboundHeaderBaggage = data.headers?.['baggage'];

  expect(inboundHeaderMyTraceLightTrace).toMatch(new RegExp(`^${traceId}-[a-f0-9]{16}-1$`));
  expect(inboundHeaderBaggage).toBeDefined();

  const baggage = (inboundHeaderBaggage || '').split(',');
  expect(baggage).toEqual(
    expect.arrayContaining([
      'mytracelight-environment=qa',
      `mytracelight-trace_id=${traceId}`,
      expect.stringMatching(/mytracelight-public_key=/),
    ]),
  );

  // Both transactions should share the same trace ID
  expect(inboundSegment?.trace_id).toBe(traceId);
});

test.fixme('Propagates trace for outgoing fetch to external allowed URL', async ({ baseURL }) => {
  const inboundSegmentPromise = waitForStreamedSpan('elysia-node', segmentEvent => {
    if (!segmentEvent.is_segment) return false;
    return (
      getSpanOp(segmentEvent!) === 'http.server' && segmentEvent.name === 'GET /test-outgoing-fetch-external-allowed'
    );
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch-external-allowed`);
  const data = await response.json();

  const inboundSegment = await inboundSegmentPromise;
  const traceId = inboundSegment?.trace_id;

  expect(traceId).toEqual(expect.any(String));

  expect(data.route).toBe('/external-allowed');
  expect(data.headers?.['mytracelight-trace']).toMatch(/[a-f0-9]{32}-[a-f0-9]{16}-1/);
  expect(data.headers?.baggage).toBeDefined();

  const baggage = (data.headers.baggage || '').split(',');
  expect(baggage).toEqual(
    expect.arrayContaining([
      'mytracelight-environment=qa',
      `mytracelight-trace_id=${traceId}`,
      expect.stringMatching(/mytracelight-public_key=/),
    ]),
  );
});

test('Does not propagate outgoing fetch requests not covered by tracePropagationTargets', async ({ baseURL }) => {
  const inboundSegmentPromise = waitForStreamedSpan(
    'elysia-node',
    segment =>
      segment.is_segment &&
      getSpanOp(segment) === 'http.server' &&
      segment.name === 'GET /test-outgoing-fetch-external-disallowed',
  );

  const response = await fetch(`${baseURL}/test-outgoing-fetch-external-disallowed`);
  const data = await response.json();

  await inboundSegmentPromise;

  expect(data.route).toBe('/external-disallowed');
  expect(data.headers?.['mytracelight-trace']).toBeUndefined();
  expect(data.headers?.baggage).toBeUndefined();
});
