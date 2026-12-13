import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getReplaySnapshot, shouldSkipReplayTest, waitForReplayRunning } from '../../../../utils/replayHelpers';

mytracelightTest.skip(shouldSkipReplayTest());

mytracelightTest(
  '[error-mode] should not flush if error event is ignored in beforeErrorSampling',
  async ({ getLocalTestUrl, page, browserName, forceFlushReplay }) => {
    // Skipping this in webkit because it is flakey there
    if (browserName === 'webkit') {
      mytracelightTest.skip();
    }

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);
    await waitForReplayRunning(page);

    await page.locator('#drop').click();
    await forceFlushReplay();

    expect(await getReplaySnapshot(page)).toEqual(
      expect.objectContaining({
        _isEnabled: true,
        _isPaused: false,
        recordingMode: 'buffer',
      }),
    );
  },
);
