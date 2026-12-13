import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequestOnUrl } from '../../../../utils/helpers';

mytracelightTest('keeps data on window.MyTraceLight intact', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const req = await waitForErrorRequestOnUrl(page, url);

  const eventData = envelopeRequestParser(req);

  expect(eventData.message).toBe('Test exception');

  const customThingy = await page.evaluate('window.MyTraceLight._customThingOnMyTraceLight');
  expect(customThingy).toBe('customThingOnMyTraceLight');
});
