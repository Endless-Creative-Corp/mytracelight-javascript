import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'should not attach `mytracelight-trace` header to fetch requests without tracing',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const requests = (
      await Promise.all([
        page.goto(url),
        Promise.all([0, 1, 2].map(idx => page.waitForRequest(`http://mytracelight-test-site.example/${idx}`))),
      ])
    )[1];

    expect(requests).toHaveLength(3);

    for (const request of requests) {
      const requestHeaders = request.headers();
      expect(requestHeaders['mytracelight-trace']).toBeUndefined();
      expect(requestHeaders['baggage']).toBeUndefined();
    }
  },
);
