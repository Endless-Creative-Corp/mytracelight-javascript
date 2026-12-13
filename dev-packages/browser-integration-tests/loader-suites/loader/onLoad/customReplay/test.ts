import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getReplayEvent, shouldSkipReplayTest, waitForReplayRequest } from '../../../../utils/replayHelpers';

mytracelightTest('should handle custom added Replay integration', async ({ getLocalTestUrl, page }) => {
  if (shouldSkipReplayTest()) {
    mytracelightTest.skip();
  }

  const req = waitForReplayRequest(page);

  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);

  const eventData = getReplayEvent(await req);

  expect(eventData).toBeDefined();
  expect(eventData.segment_id).toBe(0);

  const useCompression = await page.evaluate(() => {
    const replay = (window as any).MyTraceLight.getClient().getIntegrationByName('Replay');
    return replay._replay.getOptions().useCompression;
  });

  expect(useCompression).toEqual(false);
});
