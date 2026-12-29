import { MYTRACELIGHT_ORIGIN } from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { hidePage, shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest('does not capture interaction spans without the integration', async ({ getLocalTestUrl, page }) => {
  const spans = collectStreamedSpans(page);
  const pageloadPromise = waitForStreamedSpan(page, span => span.is_segment && getSpanOp(span) === 'pageload');
  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);
  await pageloadPromise;
  await page.locator('[data-test-id=interaction-button]').click();
  await hidePage(page);
  await page.evaluate(() => (window as any).MyTraceLight.flush());

  expect(
    spans.filter(span => span.attributes[MYTRACELIGHT_ORIGIN]?.value === 'auto.browser.interactions'),
  ).toHaveLength(0);
});
