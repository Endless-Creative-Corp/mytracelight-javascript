import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../utils/fixtures';

mytracelightTest(
  'exports a shim replayIntegration integration for non-replay bundles',
  async ({ getLocalTestUrl, page, forceFlushReplay }) => {
    const bundle = process.env.PW_BUNDLE;

    if (!bundle?.startsWith('bundle_') || bundle.includes('replay')) {
      mytracelightTest.skip();
    }

    const consoleMessages: string[] = [];
    page.on('console', msg => consoleMessages.push(msg.text()));

    let requestCount = 0;
    await page.route(/^https:\/\/dsn\.ingest\.mytracelight\.io\//, route => {
      requestCount++;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'test-id' }),
      });
    });

    const url = await getLocalTestUrl({ testDir: __dirname, skipDsnRouteHandler: true });

    await page.goto(url);
    await forceFlushReplay();

    expect(requestCount).toBe(0);
    expect(consoleMessages).toEqual([
      'You are using replayIntegration() even though this bundle does not include replay.',
    ]);
  },
);
