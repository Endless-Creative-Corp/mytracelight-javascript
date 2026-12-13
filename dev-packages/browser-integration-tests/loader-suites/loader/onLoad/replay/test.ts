import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getReplayEvent, shouldSkipReplayTest, waitForReplayRequest } from '../../../../utils/replayHelpers';

mytracelightTest('should capture a replay', async ({ getLocalTestUrl, page }) => {
  if (shouldSkipReplayTest()) {
    mytracelightTest.skip();
  }

  const req = waitForReplayRequest(page);

  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);

  const eventData = getReplayEvent(await req);

  expect(eventData).toBeDefined();
  expect(eventData.segment_id).toBe(0);
});
