import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest, waitForTracingHeadersOnUrl } from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'ignoring a trace-continued, positively sampled segment span propagates a negative sampling decision when propagating it',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://mytracelight-test-external.io');

    await page.goto(url);
    await page.locator('#fetch').click();

    const { baggage, mytracelightTrace } = await tracingHeadersPromise;
    expect(mytracelightTrace).toMatch(/12345678901234567890123456789012-[\da-f]{16}-0/);
    expect(baggage).toEqual(
      'mytracelight-trace_id=12345678901234567890123456789012,mytracelight-sample_rate=1,mytracelight-sampled=false,mytracelight-public_key=public,mytracelight-sample_rand=0.5',
    );
  },
);
