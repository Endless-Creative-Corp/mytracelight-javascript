import { MYTRACELIGHT_IDLE_SPAN_FINISH_REASON } from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest('should send a pageload span terminated via child span timeout', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const spans = collectStreamedSpans(page);
  const [pageloadSpan] = await waitForStreamedSpanAndTraceHeaderOnUrl(
    page,
    url,
    span => getSpanOp(span) === 'pageload',
  );
  await page.evaluate(() => (window as any).MyTraceLight.flush());

  expect(getSpanOp(pageloadSpan)).toBe('pageload');
  expect(pageloadSpan.attributes['mytracelight.idle_span_discarded_spans']).toBeUndefined();
  expect(spans.length).toBeGreaterThanOrEqual(2);
  const testSpan = spans.find(span => span.name === 'pageload-child-span');
  expect(testSpan).toBeDefined();
  expect(testSpan?.status).toBe('ok');
  expect(pageloadSpan.attributes[MYTRACELIGHT_IDLE_SPAN_FINISH_REASON]?.value).toBe('heartbeatFailed');
  expect(testSpan).toMatchObject({
    parent_span_id: pageloadSpan.span_id,
    trace_id: pageloadSpan.trace_id,
    end_timestamp: pageloadSpan.end_timestamp,
  });
});
