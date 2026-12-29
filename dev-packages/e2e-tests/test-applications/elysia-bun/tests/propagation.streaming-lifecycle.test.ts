import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { getSpanOp, waitForStreamedSpan } from '@mytracelight-internal/test-utils';

test('Includes mytracelight-trace and baggage in response headers', async ({ baseURL }) => {
  const response = await fetch(`${baseURL}/test-success`);

  const mytracelightTrace = response.headers.get('mytracelight-trace');
  const baggage = response.headers.get('baggage');

  expect(mytracelightTrace).toMatch(/[a-f0-9]{32}-[a-f0-9]{16}-[01]/);
  expect(baggage).toContain('mytracelight-environment=qa');
  expect(baggage).toContain('mytracelight-trace_id=');
});

// Bun's native fetch does not emit undici diagnostics channels, so the
// nativeNodeFetchIntegration cannot see these requests. `@mytracelight/bun`'s
// `fetchIntegration` instead patches the global `fetch` (like Cloudflare), which
// is what creates the spans and injects mytracelight-trace/baggage headers below.

test('Propagates trace for outgoing fetch requests', async ({ baseURL }) => {
  const id = randomUUID();

  const inboundSpanPromise = waitForStreamedSpan('elysia-bun', span => {
    return getSpanOp(span) === 'http.server' && span.name === 'GET /test-inbound-headers/:id' && span.is_segment;
  });

  const outboundSpanPromise = waitForStreamedSpan('elysia-bun', span => {
    return getSpanOp(span) === 'http.server' && span.name === 'GET /test-outgoing-fetch/:id' && span.is_segment;
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch/${id}`);
  const data = await response.json();

  const inboundSpan = await inboundSpanPromise;
  const outboundSpan = await outboundSpanPromise;

  const traceId = outboundSpan.trace_id;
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

  // Both segment spans should share the same trace ID
  expect(inboundSpan.trace_id).toBe(traceId);
});

test('Propagates trace for outgoing fetch to external allowed URL', async ({ baseURL }) => {
  const inboundSpanPromise = waitForStreamedSpan('elysia-bun', span => {
    return (
      getSpanOp(span) === 'http.server' && span.name === 'GET /test-outgoing-fetch-external-allowed' && span.is_segment
    );
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch-external-allowed`);
  const data = await response.json();

  const inboundSpan = await inboundSpanPromise;
  const traceId = inboundSpan.trace_id;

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
  const inboundSpanPromise = waitForStreamedSpan('elysia-bun', span => {
    return (
      getSpanOp(span) === 'http.server' &&
      span.name === 'GET /test-outgoing-fetch-external-disallowed' &&
      span.is_segment
    );
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch-external-disallowed`);
  const data = await response.json();

  await inboundSpanPromise;

  expect(data.route).toBe('/external-disallowed');
  expect(data.headers?.['mytracelight-trace']).toBeUndefined();
  expect(data.headers?.baggage).toBeUndefined();
});
