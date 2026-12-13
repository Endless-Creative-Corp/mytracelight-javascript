import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../utils/fixtures';
import { shouldSkipReplayTest } from '../../../utils/replayHelpers';

mytracelightTest.skip(shouldSkipReplayTest());

mytracelightTest('exceptions within rrweb and re-thrown and annotated', async ({ getLocalTestUrl, page, browserName }) => {
  if (browserName !== 'chromium') {
    mytracelightTest.skip();
  }

  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.goto(url);

  expect(
    await page.evaluate(() => {
      try {
        const s = new CSSStyleSheet();
        s.insertRule('body::-ms-expand{display: none}');
        s.insertRule('body {background-color: #fff;}');
        return s.cssRules.length;
      } catch {
        return false;
      }
    }),
  ).toBe(false);

  expect(
    await page.evaluate(() => {
      const s = new CSSStyleSheet();
      s.insertRule('body {background-color: #fff;}');
      return s.cssRules.length;
    }),
  ).toBe(1);
});
