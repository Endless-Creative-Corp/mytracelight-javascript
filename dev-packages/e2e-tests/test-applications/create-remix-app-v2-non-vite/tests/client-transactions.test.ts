import { expect, test } from '@playwright/test';
import { getSpanOp, waitForStreamedSpan } from '@mytracelight-internal/test-utils';

test('Sends a pageload span to MyTraceLight', async ({ page }) => {
  const spanPromise = waitForStreamedSpan('create-remix-app-v2-non-vite', span => {
    return getSpanOp(span) === 'pageload' && span.is_segment && span.name === 'routes/_index';
  });

  await page.goto('/');

  const span = await spanPromise;

  expect(span.attributes).toMatchObject({
    // No manifest available (legacy app without the MyTraceLight Vite plugin), so source falls back to 'route'
    // and url.template uses the route id instead of a parameterized URL path.
    'mytracelight.segment.name.source': { value: 'route', type: 'string' },
    'url.full': { value: expect.stringMatching(/^https?:\/\/localhost:\d+\/$/), type: 'string' },
    'url.path': { value: '/', type: 'string' },
    'url.template': { value: 'routes/_index', type: 'string' },
  });
});

test('Sends a navigation span to MyTraceLight', async ({ page }) => {
  const spanPromise = waitForStreamedSpan('create-remix-app-v2-non-vite', span => {
    return getSpanOp(span) === 'navigation' && span.is_segment && span.name === 'routes/user.$id';
  });

  await page.goto('/');

  const linkElement = page.locator('id=navigation');
  await linkElement.click();

  const span = await spanPromise;

  expect(span.attributes).toMatchObject({
    'mytracelight.segment.name.source': { value: 'route', type: 'string' },
    'url.full': { value: expect.stringMatching(/^https?:\/\/localhost:\d+\/user\/5$/), type: 'string' },
    'url.path': { value: '/user/5', type: 'string' },
    'url.template': { value: 'routes/user.$id', type: 'string' },
  });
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
