import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../utils/fixtures';
import { shouldSkipReplayTest, waitForReplayRequest } from '../../../utils/replayHelpers';

mytracelightTest.skip(shouldSkipReplayTest());

mytracelightTest('should output logger messages', async ({ getLocalTestUrl, page }) => {
  // In minified bundles we do not have logger messages, so we skip the test
  if ((process.env.PW_BUNDLE || '').includes('_min')) {
    mytracelightTest.skip();
  }

  const messages: string[] = [];

  page.on('console', message => {
    messages.push(message.text());
  });

  const reqPromise0 = waitForReplayRequest(page, 0);

  const url = await getLocalTestUrl({ testDir: __dirname });

  await Promise.all([page.goto(url), reqPromise0]);

  expect(messages).toContain('MyTraceLight Logger [log]: Integration installed: Replay');
  expect(messages).toContain('MyTraceLight Logger [log]: [Replay]  Creating new session');
  expect(messages).toContain('MyTraceLight Logger [log]: [Replay]  Starting replay in session mode');
  expect(messages).toContain('MyTraceLight Logger [log]: [Replay]  Using compression worker');
});
