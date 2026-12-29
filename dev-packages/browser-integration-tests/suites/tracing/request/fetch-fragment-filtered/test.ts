import { HTTP_CLIENT } from '@mytracelight/conventions/op';
import { URL_FRAGMENT, URL_FULL, URL_QUERY } from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'filters sensitive pairs in the URL fragment of fetch request spans',
  async ({ getLocalTestUrl, page }) => {
    await page.route('http://mytracelight-test-site.example/*', route => route.fulfill({ body: 'ok' }));

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const requestPromise = waitForStreamedSpan(page, span => getSpanOp(span) === HTTP_CLIENT);
    await page.locator('#btnFragment').click();
    const requestSpan = await requestPromise;

    expect(requestSpan.attributes).toMatchObject({
      [URL_FULL]: {
        type: 'string',
        value: 'http://mytracelight-test-site.example/callback?id=1#access_token=[Filtered]&state=xyz',
      },
      [URL_QUERY]: { type: 'string', value: 'id=1' },
      [URL_FRAGMENT]: { type: 'string', value: 'access_token=[Filtered]&state=xyz' },
    });
  },
);
