import { expect, test } from '@playwright/test';
import type { SerializedStreamedSpan } from '@mytracelight-internal/test-utils';
import { getSpanOp, waitForStreamedSpans } from '@mytracelight-internal/test-utils';
import { APP_NAME, RUNTIME } from '../constants';

test.describe('Trace propagation', () => {
  test('should inject metatags in ssr pageload', async ({ page }) => {
    await page.goto(`/`);
    const mytracelightTraceContent = await page.getAttribute('meta[name="mytracelight-trace"]', 'content');
    expect(mytracelightTraceContent).toBeDefined();
    expect(mytracelightTraceContent).toMatch(/^[a-f0-9]{32}-[a-f0-9]{16}-[01]$/);
    const baggageContent = await page.getAttribute('meta[name="baggage"]', 'content');
    expect(baggageContent).toBeDefined();
    expect(baggageContent).toContain('mytracelight-environment=qa');
    expect(baggageContent).toContain('mytracelight-public_key=');
    expect(baggageContent).toContain('mytracelight-trace_id=');
    expect(baggageContent).toContain('mytracelight-transaction=');
    expect(baggageContent).toContain('mytracelight-sampled=');
  });

  test('should have trace connection', async ({ page }) => {
    // Streamed spans are buffered before they flush, so spans from an earlier page load can still be
    // arriving here. The document advertises its own trace in the `mytracelight-trace` meta tag, so that is
    // what tells this page load's spans apart rather than the op or the URL.
    const streamedSpans: SerializedStreamedSpan[] = [];
    void waitForStreamedSpans(APP_NAME, spans => {
      streamedSpans.push(...spans);
      return false;
    });

    await page.goto(`/`);

    const mytracelightTrace = await page.getAttribute('meta[name="mytracelight-trace"]', 'content');
    const [traceId, handlerSpanId] = (mytracelightTrace ?? '').split('-');
    expect(traceId).toMatch(/^[a-f0-9]{32}$/);
    expect(handlerSpanId).toMatch(/^[a-f0-9]{16}$/);

    // The client continues the server trace, so its pageload span hangs off the span the meta tag
    // names. Selecting it that way, rather than by op, is what makes the trace assertion below mean
    // something: a pageload that failed to continue the trace would have no parent at all.
    const findClientSpan = () =>
      streamedSpans.find(
        span => getSpanOp(span) === 'pageload' && span.is_segment && span.parent_span_id === handlerSpanId,
      );
    await expect.poll(findClientSpan).toBeDefined();
    expect(findClientSpan()!.trace_id).toBe(traceId);

    const findServerSegmentSpan = () =>
      streamedSpans.find(span => getSpanOp(span) === 'http.server' && span.is_segment && span.trace_id === traceId);
    await expect.poll(findServerSegmentSpan).toBeDefined();

    const requestHandlerSpan = streamedSpans.find(span => span.span_id === handlerSpanId);
    expect(requestHandlerSpan).toBeDefined();
    // On Node and Deno the Express request handler span is active while the page renders. Without an Express
    // layer (Cloudflare, and Bun, where Express is not instrumented under `bun run`) the tag names the
    // http.server segment itself.
    expect(getSpanOp(requestHandlerSpan!)).toBe(
      RUNTIME === 'cloudflare' || RUNTIME === 'bun' ? 'http.server' : 'handler',
    );
    expect(requestHandlerSpan!.trace_id).toBe(traceId);
  });

  test('should not have trace connection for prerendered pages', async ({ page }) => {
    await page.goto('/performance/static');

    const mytracelightTraceElement = await page.$('meta[name="mytracelight-trace"]');
    expect(mytracelightTraceElement).toBeNull();
  });
});
