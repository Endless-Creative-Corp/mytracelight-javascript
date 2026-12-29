import { expect } from '@playwright/test';
import { TRACEPARENT_REGEXP } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'merges `baggage` headers of pre-existing non-mytracelight XHR requests',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const requestPromise = page.waitForRequest('http://mytracelight-test-site.example/1');

    await page.goto(url);

    const request = await requestPromise;

    const requestHeaders = request.headers();
    expect(requestHeaders).toMatchObject({
      'mytracelight-trace': expect.stringMatching(TRACEPARENT_REGEXP),
      baggage: expect.stringMatching(/^someVendor-foo=bar, mytracelight-.*$/),
      'x-test-header': 'existing-header',
    });
  },
);
