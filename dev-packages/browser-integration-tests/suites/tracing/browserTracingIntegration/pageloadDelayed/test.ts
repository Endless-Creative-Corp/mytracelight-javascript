import { MYTRACELIGHT_SEGMENT_NAME_SOURCE } from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest('should create a pageload span when initialized delayed', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const spans = collectStreamedSpans(page);
  const [pageloadSpan] = await waitForStreamedSpanAndTraceHeaderOnUrl(
    page,
    url,
    span => getSpanOp(span) === 'pageload',
  );
  await page.evaluate(() => (window as any).MyTraceLight.flush());
  const timeOrigin = await page.evaluate<number>('window._testBaseTimestamp');
  const timeoutTimestamp = await page.evaluate<number>('window._testTimeoutTimestamp');

  const { start_timestamp: startTimestamp } = pageloadSpan;

  expect(startTimestamp).toBeCloseTo(timeOrigin, 1);
  expect(startTimestamp).toBeLessThan(timeoutTimestamp);

  expect(getSpanOp(pageloadSpan)).toBe('pageload');
  expect(spans.filter(span => !span.is_segment).length).toBeGreaterThan(0);
  expect(pageloadSpan.attributes[MYTRACELIGHT_SEGMENT_NAME_SOURCE]?.value).toEqual('url');
});
