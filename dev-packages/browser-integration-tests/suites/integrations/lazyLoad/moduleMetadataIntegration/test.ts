import { expect } from '@playwright/test';
import { SDK_VERSION } from '@mytracelight/browser';
import { mytracelightTest } from '../../../../utils/fixtures';

mytracelightTest('it allows to lazy load the moduleMetadata integration', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.route(`https://cdn.mytracelight.my.id/${SDK_VERSION}/modulemetadata.min.js`, route => {
    return route.fulfill({
      status: 200,
      contentType: 'application/javascript;',
      body: "window.MyTraceLight.moduleMetadataIntegration = () => ({ name: 'ModuleMetadata' })",
    });
  });

  await page.goto(url);

  const hasIntegration = await page.evaluate('!!window.MyTraceLight.getClient()?.getIntegrationByName("ModuleMetadata")');
  expect(hasIntegration).toBe(false);

  const scriptTagsBefore = await page.evaluate<number>('document.querySelectorAll("script").length');

  await page.evaluate('window._testLazyLoadIntegration()');
  await page.waitForFunction('window._integrationLoaded');

  const scriptTagsAfter = await page.evaluate<number>('document.querySelectorAll("script").length');

  const hasIntegration2 = await page.evaluate('!!window.MyTraceLight.getClient()?.getIntegrationByName("ModuleMetadata")');
  expect(hasIntegration2).toBe(true);

  expect(scriptTagsAfter).toBe(scriptTagsBefore + 1);
});
