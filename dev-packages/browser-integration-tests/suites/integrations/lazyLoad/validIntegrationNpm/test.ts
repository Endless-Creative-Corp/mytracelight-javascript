import { expect } from '@playwright/test';
import { SDK_VERSION } from '@mytracelight/browser';
import { mytracelightTest } from '../../../../utils/fixtures';

mytracelightTest('it allows to lazy load an integration when using the NPM package', async ({ getLocalTestUrl, page }) => {
  const bundle = process.env.PW_BUNDLE || '';
  // We only want to run this in non-CDN bundle mode
  if (bundle.startsWith('bundle')) {
    mytracelightTest.skip();
  }

  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.route(`https://cdn.mytracelight.my.id/${SDK_VERSION}/httpclient.min.js`, route => {
    return route.fulfill({
      status: 200,
      contentType: 'application/javascript;',
      body: "window.MyTraceLight = window.MyTraceLight || {};window.MyTraceLight.httpClientIntegration = () => ({ name: 'HttpClient' })",
    });
  });

  await page.goto(url);

  const hasIntegration = await page.evaluate('!!window._testMyTraceLight.getClient().getIntegrationByName("HttpClient")');
  expect(hasIntegration).toBe(false);

  const scriptTagsBefore = await page.evaluate<number>('document.querySelectorAll("script").length');

  await page.evaluate('window._testLazyLoadIntegration()');
  await page.waitForFunction('window._integrationLoaded');

  const scriptTagsAfter = await page.evaluate<number>('document.querySelectorAll("script").length');

  const hasIntegration2 = await page.evaluate('!!window._testMyTraceLight.getClient().getIntegrationByName("HttpClient")');
  expect(hasIntegration2).toBe(true);

  expect(scriptTagsAfter).toBe(scriptTagsBefore + 1);
});
