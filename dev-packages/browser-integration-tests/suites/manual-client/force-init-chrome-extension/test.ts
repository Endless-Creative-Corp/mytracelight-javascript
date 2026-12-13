import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../utils/fixtures';

mytracelightTest(
  'initializes inside a Chrome browser extension if `skipBrowserExtensionCheck` is set',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    await page.goto(url);

    const isInitialized = await page.evaluate(() => {
      return !!(window as any).MyTraceLight.isInitialized();
    });

    expect(isInitialized).toBe(true);
  },
);
