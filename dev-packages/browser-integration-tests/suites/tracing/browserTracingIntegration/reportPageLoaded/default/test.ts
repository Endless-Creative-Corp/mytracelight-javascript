import {
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  MYTRACELIGHT_IDLE_SPAN_FINISH_REASON,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE } from '@mytracelight/browser';

import { mytracelightTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'waits for MyTraceLight.reportPageLoaded() to be called when `enableReportPageLoaded` is true',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');

    await page.goto(url);

    const pageloadSpan = await pageloadSpanPromise;

    const spanDurationSeconds = pageloadSpan.end_timestamp - pageloadSpan.start_timestamp;

    expect(pageloadSpan.attributes).toMatchObject({
      [MYTRACELIGHT_ORIGIN]: { type: 'string', value: 'auto.pageload.browser' },
      [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]: expect.objectContaining({ value: 1 }),
      [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: { type: 'string', value: 'url' },
      [MYTRACELIGHT_OP]: { type: 'string', value: 'pageload' },
      [MYTRACELIGHT_IDLE_SPAN_FINISH_REASON]: { type: 'string', value: 'reportPageLoaded' },
    });

    // We wait for 2.5 seconds before calling MyTraceLight.reportPageLoaded(). The span starts at navigation start,
    // but the timeout only starts once the bundle has executed, so allow generous upper headroom for slow CI.
    expect(spanDurationSeconds).toBeGreaterThan(2);
    expect(spanDurationSeconds).toBeLessThan(4);
  },
);
