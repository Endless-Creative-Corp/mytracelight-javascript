import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../utils/fixtures';

/**
 * This test is mostly relevant for ensuring that the logger works in all combinations of CDN bundles.
 * Even if feedback is included via the CDN, this test ensures that the logger is working correctly.
 */
mytracelightTest('should log error correctly', async ({ getLocalTestUrl, page }) => {
  // In minified bundles we do not have logger messages, so we skip the test
  if ((process.env.PW_BUNDLE || '').includes('_min')) {
    mytracelightTest.skip();
  }

  const messages: string[] = [];

  page.on('console', message => {
    messages.push(message.text());
  });

  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.goto(url);

  expect(messages).toContain('MyTraceLight Logger [log]: Integration installed: Feedback');
  expect(messages).toContain('MyTraceLight Logger [error]: [Feedback] Unable to attach to target element');
});
