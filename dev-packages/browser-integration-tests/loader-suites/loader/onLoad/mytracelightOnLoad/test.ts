import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequestOnUrl } from '../../../../utils/helpers';

mytracelightTest('mytracelightOnLoad callback is called before MyTraceLight.onLoad()', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const req = await waitForErrorRequestOnUrl(page, url);

  const eventData = envelopeRequestParser(req);

  expect(eventData.message).toBe('Test exception');

  expect(await page.evaluate('MyTraceLight.getClient().getOptions().tracesSampleRate')).toEqual(0.123);
});
