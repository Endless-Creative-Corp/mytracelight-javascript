import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getReplaySnapshot, shouldSkipReplayTest } from '../../../../utils/replayHelpers';

mytracelightTest.skip(shouldSkipReplayTest());

mytracelightTest('does not setup up canvas without ReplayCanvas integration', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.goto(url);

  const replay = await getReplaySnapshot(page);
  const canvasOptions = replay._canvas;
  expect(canvasOptions).toBe(undefined);
  expect(replay._hasCanvas).toBe(false);
});
