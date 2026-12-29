import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@mytracelight-internal/test-utils';

test('Sends a pageload transaction to MyTraceLight', async ({ page }) => {
  const transactionPromise = waitForTransaction('create-remix-app-v2', transactionEvent => {
    return transactionEvent.contexts?.trace?.op === 'pageload' && transactionEvent.transaction === '/';
  });

  await page.goto('/');

  const transactionEvent = await transactionPromise;

  expect(transactionEvent).toBeDefined();
  expect(transactionEvent.contexts?.trace?.data).toEqual(
    expect.objectContaining({
      'mytracelight.segment.name.source': 'route',
      'url.full': expect.stringMatching(/^https?:\/\/localhost:\d+\/$/),
      'url.path': '/',
      'url.template': '/',
    }),
  );
});

test('Sends a navigation transaction to MyTraceLight', async ({ page }) => {
  const transactionPromise = waitForTransaction('create-remix-app-v2', transactionEvent => {
    return transactionEvent.contexts?.trace?.op === 'navigation' && transactionEvent.transaction === '/user/:id';
  });

  await page.goto('/');

  const linkElement = page.locator('id=navigation');
  await linkElement.click();

  const transactionEvent = await transactionPromise;

  expect(transactionEvent).toBeDefined();
  expect(transactionEvent.contexts?.trace?.data).toEqual(
    expect.objectContaining({
      'mytracelight.segment.name.source': 'route',
      'url.full': expect.stringMatching(/^https?:\/\/localhost:\d+\/user\/5$/),
      'url.path': '/user/5',
      'url.template': '/user/:id',
    }),
  );
});

test('Renders `mytracelight-trace` and `baggage` meta tags for the root route', async ({ page }) => {
  await page.goto('/');

  const mytracelightTraceMetaTag = await page.waitForSelector('meta[name="mytracelight-trace"]', {
    state: 'attached',
  });
  const baggageMetaTag = await page.waitForSelector('meta[name="baggage"]', {
    state: 'attached',
  });

  expect(mytracelightTraceMetaTag).toBeTruthy();
  expect(baggageMetaTag).toBeTruthy();
});

test('Renders `mytracelight-trace` and `baggage` meta tags for a sub-route', async ({ page }) => {
  await page.goto('/user/123');

  const mytracelightTraceMetaTag = await page.waitForSelector('meta[name="mytracelight-trace"]', {
    state: 'attached',
  });
  const baggageMetaTag = await page.waitForSelector('meta[name="baggage"]', {
    state: 'attached',
  });

  expect(mytracelightTraceMetaTag).toBeTruthy();
  expect(baggageMetaTag).toBeTruthy();
});
