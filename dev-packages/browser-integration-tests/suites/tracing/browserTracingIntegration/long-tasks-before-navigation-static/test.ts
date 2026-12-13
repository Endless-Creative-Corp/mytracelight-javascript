import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest, shouldSkipTracingTest } from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  "doesn't capture long task spans starting before a navigation in the navigation transaction",
  async ({ browserName, getLocalTestUrl, page }) => {
    // Long tasks only work on chrome
    if (browserName !== 'chromium') {
      mytracelightTest.skip();
    }
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('**/path/to/script.js', route => route.fulfill({ path: `${__dirname}/assets/script.js` }));

    await page.goto(url);

    const navigationTransactionEventPromise = getFirstMyTraceLightEnvelopeRequest<Event>(page);

    await page.locator('#myButton').click();

    const navigationTransactionEvent = await navigationTransactionEventPromise;

    expect(navigationTransactionEvent.contexts?.trace?.op).toBe('navigation');

    const longTaskSpans = navigationTransactionEvent?.spans?.filter(span => span.op === 'ui.long_task');
    expect(longTaskSpans).toHaveLength(0);
  },
);
