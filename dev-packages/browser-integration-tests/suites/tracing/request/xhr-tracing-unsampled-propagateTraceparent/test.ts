import { expect } from '@playwright/test';
import { extractTraceparentData } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'attaches traceparent header to unsampled xhr requests, if `propagateTraceparent` is true',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const [, request] = await Promise.all([
      page.goto(url),
      page.waitForRequest('http://mytracelight-test-site.example/0'),
    ]);

    const requestHeaders1 = request.headers();
    const traceparentData = extractTraceparentData(requestHeaders1['mytracelight-trace']);
    expect(requestHeaders1).toMatchObject({
      'mytracelight-trace': `${traceparentData?.traceId}-${traceparentData?.parentSpanId}-0`,
      baggage: expect.stringContaining(`mytracelight-trace_id=${traceparentData?.traceId}`),
      traceparent: `00-${traceparentData?.traceId}-${traceparentData?.parentSpanId}-00`,
    });
  },
);
