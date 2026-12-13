import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getReplaySnapshot, shouldSkipReplayTest } from '../../../../utils/replayHelpers';

mytracelightTest.skip(shouldSkipReplayTest());

mytracelightTest(
  '[error-mode] should handle errors that result in API error response',
  async ({ getLocalTestUrl, page, forceFlushReplay }) => {
    let callsToMyTraceLight = 0;

    await page.route(/^https:\/\/dsn\.ingest\.mytracelight\.io\//, route => {
      callsToMyTraceLight++;

      return route.fulfill({
        status: 422,
        contentType: 'application/json',
      });
    });

    const url = await getLocalTestUrl({ testDir: __dirname, skipDsnRouteHandler: true });

    await page.goto(url);
    await forceFlushReplay();
    expect(callsToMyTraceLight).toEqual(0);

    await page.locator('#error').click();

    await page.locator('#log').click();
    await forceFlushReplay();

    // Only sent once, but since API failed we do not go into session mode
    expect(callsToMyTraceLight).toEqual(1);

    const replay = await getReplaySnapshot(page);
    expect(replay.recordingMode).toBe('buffer');
  },
);
