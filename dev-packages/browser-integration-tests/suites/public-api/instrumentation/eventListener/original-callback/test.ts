import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../../utils/fixtures';

mytracelightTest(
  'should remove the original callback if it was registered before MyTraceLight initialized (w. original method)',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const capturedCalled = await page.evaluate(() => {
      // @ts-expect-error defined in subject.js
      return window.capturedCall;
    });

    expect(capturedCalled).toBe(false);
  },
);
