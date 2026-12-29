import {
  MYTRACELIGHT_IDLE_SPAN_FINISH_REASON,
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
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
  'final timeout cancels the pageload span even if `enableReportPageLoaded` is true',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');

    await page.goto(url);

    const pageloadSpan = await pageloadSpanPromise;

    const initTimestamp = await page.evaluate<number>('window._testInitTimestamp');
    const secondsFromInitToSpanEnd = pageloadSpan.end_timestamp - initTimestamp;

    expect(pageloadSpan.attributes).toMatchObject({
      [MYTRACELIGHT_ORIGIN]: { type: 'string', value: 'auto.pageload.browser' },
      [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]: expect.objectContaining({ value: 1 }),
      [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: { type: 'string', value: 'url' },
      [MYTRACELIGHT_OP]: { type: 'string', value: 'pageload' },
      [MYTRACELIGHT_IDLE_SPAN_FINISH_REASON]: { type: 'string', value: 'finalTimeout' },
    });

    // The final timeout of 3 seconds starts at `MyTraceLight.init()`. The span starts earlier, at the time origin.
    // the margins are to account for timing weirdness in CI to avoid flakes
    expect(secondsFromInitToSpanEnd).toBeGreaterThan(2.5);
    expect(secondsFromInitToSpanEnd).toBeLessThan(3.5);
  },
);
