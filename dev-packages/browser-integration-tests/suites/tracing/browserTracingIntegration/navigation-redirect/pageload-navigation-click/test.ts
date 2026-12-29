import { MYTRACELIGHT_SEGMENT_ID, MYTRACELIGHT_OP } from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  "doesn't create a navigation.redirect span if a click happened before navigation",
  async ({ getLocalTestUrl, page }) => {
    const allSpans = collectStreamedSpans(page);
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');
    const navigationSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'navigation');

    await page.goto(url);

    const pageloadSpan = await pageloadSpanPromise;
    await page.evaluate(() => (window as any).MyTraceLight.flush());
    // Ensure a navigation span is sent, too
    await navigationSpanPromise;

    const pageloadSpans = allSpans.filter(
      span => span.attributes[MYTRACELIGHT_SEGMENT_ID]?.value === pageloadSpan.span_id,
    );

    expect(pageloadSpans).not.toContainEqual(
      expect.objectContaining({
        attributes: expect.objectContaining({ [MYTRACELIGHT_OP]: { type: 'string', value: 'navigation.redirect' } }),
      }),
    );
  },
);
