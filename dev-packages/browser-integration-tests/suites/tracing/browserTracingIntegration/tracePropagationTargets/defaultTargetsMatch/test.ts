import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'should attach `mytracelight-trace` and `baggage` header to same-origin requests when no tracePropagationTargets are defined',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const requests = (
      await Promise.all([page.goto(url), Promise.all([0, 1, 2].map(idx => page.waitForRequest(`**/${idx}`)))])
    )[1];

    expect(requests).toHaveLength(3);

    for (const request of requests) {
      const requestHeaders = request.headers();
      expect(requestHeaders).toMatchObject({
        'mytracelight-trace': expect.any(String),
        baggage: expect.any(String),
      });
    }
  },
);
