import { expect, test } from '@playwright/test';

test.skip(process.env.TEST_ENV !== 'prod-import-hook-nitro', 'Only runs with `--import @mytracelight/nitro/import`');

test('`@mytracelight/nitro/import` sets up channel injection without `MyTraceLight.init()`', async ({ request }) => {
  const response = await request.get('/api/test-import-hook');

  expect(await response.json()).toEqual({ runtimeInjection: true });
});
