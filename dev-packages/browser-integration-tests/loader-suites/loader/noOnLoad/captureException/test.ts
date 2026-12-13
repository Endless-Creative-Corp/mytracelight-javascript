import { expect } from '@playwright/test';
import { SDK_VERSION } from '@mytracelight/browser';
import { mytracelightTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequestOnUrl } from '../../../../utils/helpers';

mytracelightTest('captureException works', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const req = await waitForErrorRequestOnUrl(page, url);

  const eventData = envelopeRequestParser(req);

  expect(eventData.message).toBe('Test exception');
});

mytracelightTest('should capture correct SDK metadata', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const req = await waitForErrorRequestOnUrl(page, url);

  const eventData = envelopeRequestParser(req);

  expect(eventData.sdk).toMatchObject({
    name: 'mytracelight.javascript.browser',
    version: SDK_VERSION,
    integrations: expect.any(Object),
    packages: [
      {
        name: 'loader:@mytracelight/browser',
        version: SDK_VERSION,
      },
    ],
  });
});
