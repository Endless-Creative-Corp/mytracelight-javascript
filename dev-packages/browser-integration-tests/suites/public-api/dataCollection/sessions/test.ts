import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../utils/helpers';

mytracelightTest('sets attrs.ip_address user to {{auto}} on sessions by default', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const session = await getFirstMyTraceLightEnvelopeRequest(page, url);
  expect((session as any).attrs.ip_address).toBe('{{auto}}');
});
