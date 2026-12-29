import { expect, test } from '@playwright/test';
import type { SerializedStreamedSpan } from '@mytracelight-internal/test-utils';
import { getSpanOp, waitForStreamedSpan, waitForStreamedSpans } from '@mytracelight-internal/test-utils';

const APP_NAME = 'hydrogen-react-router-7';

test.describe.configure({ mode: 'serial' });

test('Sends a parameterized span name to MyTraceLight', async ({ page }) => {
  const requestStart = Number(process.hrtime.bigint());
  await page.goto('/user/123');
  const traceId = (await page.locator('meta[name="mytracelight-trace"]').getAttribute('content'))?.split('-')[0];

  const spanPromise = waitForStreamedSpan(
    APP_NAME,
    span => {
      // The span name is parameterized (route pattern, not the actual URL).
      return (
        getSpanOp(span) === 'http.server' &&
        span.is_segment &&
        span.name === 'GET /user/:id' &&
        span.trace_id === traceId
      );
    },
    requestStart,
  );

  const span = await spanPromise;

  expect(span.attributes['mytracelight.segment.name.source']?.value).toBe('route');
});

test('Sends two linked spans (server & client) to MyTraceLight', async ({ page }) => {
  // Streamed spans are buffered before they flush, so spans from an earlier page load can still be
  // arriving here. The document advertises its own trace in the `mytracelight-trace` meta tag, so that is
  // what tells this page load's spans apart rather than the op or the URL.
  const streamedSpans: SerializedStreamedSpan[] = [];
  void waitForStreamedSpans(APP_NAME, spans => {
    streamedSpans.push(...spans);
    return false;
  });

  await page.goto('/');

  const mytracelightTrace = await page.getAttribute('meta[name="mytracelight-trace"]', 'content');
  const [traceId] = (mytracelightTrace ?? '').split('-');
  expect(traceId).toMatch(/^[a-f0-9]{32}$/);

  const findServerSegmentSpan = () =>
    streamedSpans.find(span => getSpanOp(span) === 'http.server' && span.is_segment && span.trace_id === traceId);
  await expect.poll(findServerSegmentSpan).toBeDefined();
  expect(findServerSegmentSpan()!.name).toBe('GET /');

  const findPageloadSpan = () =>
    streamedSpans.find(span => getSpanOp(span) === 'pageload' && span.is_segment && span.trace_id === traceId);
  await expect.poll(findPageloadSpan).toBeDefined();
  expect(findPageloadSpan()!.name).toBe('/');
  expect(findPageloadSpan()!.span_id).not.toBe(findServerSegmentSpan()!.span_id);
});
