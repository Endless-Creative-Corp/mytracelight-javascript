import { expect, test } from '@playwright/test';
import { waitForRequest } from '@mytracelight-internal/test-utils';
import { SDK_VERSION } from '@mytracelight/node';

test('sends user-agent header with SDK name and version in envelope requests', async ({ baseURL }) => {
  const requestPromise = waitForRequest('node-express', () => true);

  await fetch(`${baseURL}/test-exception/123`);

  const request = await requestPromise;

  expect(request.rawProxyRequestHeaders).toMatchObject({
    'user-agent': `mytracelight.javascript.node/${SDK_VERSION}`,
  });
});
