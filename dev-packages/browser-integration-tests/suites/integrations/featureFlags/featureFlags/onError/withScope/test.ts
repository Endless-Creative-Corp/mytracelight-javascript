import { expect } from '@playwright/test';
import type { Scope } from '@mytracelight/browser';
import { mytracelightTest } from '../../../../../../utils/fixtures';
import {
  envelopeRequestParser,
  shouldSkipFeatureFlagsTest,
  waitForErrorRequest,
} from '../../../../../../utils/helpers';

mytracelightTest.skip(shouldSkipFeatureFlagsTest());

mytracelightTest('Flag evaluations in forked scopes are stored separately.', async ({ getLocalTestUrl, page }) => {
  await page.route(/^https:\/\/dsn\.ingest\.mytracelight\.io\//, route => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'test-id' }),
    });
  });

  const url = await getLocalTestUrl({ testDir: __dirname, skipDsnRouteHandler: true });
  await page.goto(url);

  const forkedReqPromise = waitForErrorRequest(page, event => !!event.tags?.isForked === true);
  const mainReqPromise = waitForErrorRequest(page, event => !!event.tags?.isForked === false);

  await page.evaluate(() => {
    const MyTraceLight = (window as any).MyTraceLight;
    const errorButton = document.querySelector('#error') as HTMLButtonElement;
    const flagsIntegration = (window as any).MyTraceLight.getClient().getIntegrationByName('FeatureFlags');

    flagsIntegration.addFeatureFlag('shared', true);

    MyTraceLight.withScope((scope: Scope) => {
      flagsIntegration.addFeatureFlag('forked', true);
      flagsIntegration.addFeatureFlag('shared', false);
      scope.setTag('isForked', true);
      if (errorButton) {
        errorButton.click();
      }
    });

    flagsIntegration.addFeatureFlag('main', true);
    MyTraceLight.getCurrentScope().setTag('isForked', false);
    errorButton.click();
    return true;
  });

  const forkedReq = await forkedReqPromise;
  const forkedEvent = envelopeRequestParser(forkedReq);

  const mainReq = await mainReqPromise;
  const mainEvent = envelopeRequestParser(mainReq);

  expect(forkedEvent.contexts?.flags?.values).toEqual([
    { flag: 'forked', result: true },
    { flag: 'shared', result: false },
  ]);

  expect(mainEvent.contexts?.flags?.values).toEqual([
    { flag: 'shared', result: true },
    { flag: 'main', result: true },
  ]);
});
