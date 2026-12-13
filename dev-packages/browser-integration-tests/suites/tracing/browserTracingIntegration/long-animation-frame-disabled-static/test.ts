import type { Route } from '@playwright/test';
import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest, shouldSkipTracingTest } from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'should not capture long animation frame when flag is disabled.',
  async ({ browserName, getLocalTestUrl, page }) => {
    // Long animation frames only work on chrome
    if (browserName !== 'chromium') {
      mytracelightTest.skip();
    }

    await page.route('**/path/to/script.js', (route: Route) =>
      route.fulfill({ path: `${__dirname}/assets/script.js` }),
    );

    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);
    const uiSpans = eventData.spans?.filter(({ op }) => op?.startsWith('ui'));

    expect(uiSpans?.length).toBe(0);
  },
);
