import { expect, test } from '@playwright/test';

test('Initially loaded page contains trace meta tags from backend trace', async ({ page }) => {
  await page.goto('/');

  const mytracelightTraceMetaTag = page.locator('meta[name="mytracelight-trace"]').first();
  const mytracelightTraceContent = await mytracelightTraceMetaTag.getAttribute('content');

  const baggageMetaTag = page.locator('meta[name="baggage"]').first();
  const baggageContent = await baggageMetaTag.getAttribute('content');

  // ensure that we do not pass a sampled -1 or -0 flag at the end:
  expect(mytracelightTraceContent).toMatch(/^[a-f0-9]{32}-[a-f0-9]{16}$/);

  expect(baggageContent?.length).toBeGreaterThan(0);

  const traceId = mytracelightTraceContent!.split('-')[0];

  expect(baggageContent).toContain('mytracelight-environment=qa');
  expect(baggageContent).toContain(`mytracelight-trace_id=${traceId}`);
  // ensure baggage also doesn't contain a sampled flag
  expect(baggageContent).not.toContain('mytracelight-sampled=');
});
