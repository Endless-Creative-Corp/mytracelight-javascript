import { MYTRACELIGHT_OP } from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest('should call onRequestSpanStart hook', async ({ browserName, getLocalTestUrl, page }) => {
  const supportedBrowsers = ['chromium', 'firefox'];

  if (!supportedBrowsers.includes(browserName)) {
    mytracelightTest.skip();
  }

  await page.route('http://mytracelight-test-site-fetch.example/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '',
    });
  });
  await page.route('http://mytracelight-test-site-xhr.example/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '',
    });
  });

  const url = await getLocalTestUrl({ testDir: __dirname });

  const spans = collectStreamedSpans(page);
  await waitForStreamedSpanAndTraceHeaderOnUrl(page, url, span => getSpanOp(span) === 'pageload');
  await page.evaluate(() => (window as any).MyTraceLight.flush());

  expect(spans).toContainEqual(
    expect.objectContaining({
      attributes: expect.objectContaining({
        [MYTRACELIGHT_OP]: { type: 'string', value: 'http.client' },
        'hook.called.headers': { type: 'string', value: 'xhr' },
      }),
    }),
  );

  expect(spans).toContainEqual(
    expect.objectContaining({
      attributes: expect.objectContaining({
        [MYTRACELIGHT_OP]: { type: 'string', value: 'http.client' },
        'hook.called.headers': { type: 'string', value: 'fetch' },
      }),
    }),
  );
});
