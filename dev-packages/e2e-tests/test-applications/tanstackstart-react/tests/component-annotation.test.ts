import { expect, test } from '@playwright/test';

test('Annotates React components with their name and source file', async ({ page }) => {
  await page.goto('/test-middleware');

  const component = page.locator('[data-mytracelight-component="TestMiddleware"]');

  await expect(component).toBeVisible();
  await expect(component).toHaveAttribute('data-mytracelight-source-file', 'test-middleware.tsx');
});
