import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE } from '@mytracelight/core';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../../utils/spanUtils';
import {
  MYTRACELIGHT_IDLE_SPAN_FINISH_REASON,
  USER_AGENT_ORIGINAL,
  MYTRACELIGHT_SEGMENT_ID,
  MYTRACELIGHT_SEGMENT_NAME,
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  URL_FULL,
  URL_PATH,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'creates a pageload and navigation root spans each with multiple navigation.redirect childspans',
  async ({ getLocalTestUrl, page }) => {
    const allSpans = collectStreamedSpans(page);
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');
    const navigationSpanPromise = waitForStreamedSpan(
      page,
      span => getSpanOp(span) === 'navigation' && span.attributes[URL_PATH]?.value === '/next-page',
    );

    await page.goto(url);

    const pageloadSpan = await pageloadSpanPromise;
    const navigationSpan = await navigationSpanPromise;
    await page.evaluate(() => (window as any).MyTraceLight.flush());

    expect(getSpanOp(pageloadSpan)).toBe('pageload');

    expect(pageloadSpan.attributes).toMatchObject({
      [MYTRACELIGHT_ORIGIN]: { type: 'string', value: 'auto.pageload.browser' },
      [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]: { type: 'integer', value: 1 },
      [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: { type: 'string', value: 'url' },
      [MYTRACELIGHT_OP]: { type: 'string', value: 'pageload' },
      [MYTRACELIGHT_IDLE_SPAN_FINISH_REASON]: { type: 'string', value: 'cancelled' },
    });

    expect(pageloadSpan.attributes).toMatchObject({
      [USER_AGENT_ORIGINAL]: { type: 'string', value: expect.any(String) },
      [URL_FULL]: { type: 'string', value: 'http://mytracelight-test.io/index.html' },
    });

    const spans = allSpans.filter(span => span.attributes[MYTRACELIGHT_SEGMENT_ID]?.value === pageloadSpan.span_id);

    const redirectSpans = spans.filter(span => getSpanOp(span) === 'navigation.redirect');
    expect(redirectSpans).toHaveLength(3);

    redirectSpans.forEach(redirectSpan => {
      expect(redirectSpan?.end_timestamp).toEqual(redirectSpan?.start_timestamp);
      expect(redirectSpan).toMatchObject({
        attributes: {
          [MYTRACELIGHT_OP]: { type: 'string', value: 'navigation.redirect' },
          [MYTRACELIGHT_ORIGIN]: { type: 'string', value: 'auto.navigation.browser' },
          [MYTRACELIGHT_SEGMENT_ID]: { type: 'string', value: pageloadSpan.span_id },
          [MYTRACELIGHT_SEGMENT_NAME]: { type: 'string', value: 'Pageload' },
          [URL_FULL]: { type: 'string', value: expect.any(String) },
          [URL_PATH]: { type: 'string', value: expect.any(String) },
        },
        name: 'Navigation',
        is_segment: false,
        status: 'ok',
        parent_span_id: pageloadSpan.span_id,
        span_id: expect.any(String),
        start_timestamp: expect.any(Number),
        end_timestamp: expect.any(Number),
        trace_id: expect.any(String),
      });
    });

    expect(getSpanOp(navigationSpan)).toBe('navigation');
    expect(navigationSpan.name).toEqual('Navigation');
    expect(navigationSpan.attributes[URL_PATH]?.value).toEqual('/next-page');

    // 2 subsequent redirects belonging to the navigation root span
    expect(
      allSpans
        .filter(span => span.attributes[MYTRACELIGHT_SEGMENT_ID]?.value === navigationSpan.span_id)
        .filter(span => getSpanOp(span) === 'navigation.redirect'),
    ).toHaveLength(2);
  },
);
