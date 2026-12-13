import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../utils/helpers';

mytracelightTest('should allow to ignore specific urls', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);

  expect(eventData.exception?.values?.[0].type).toEqual('Error');
  expect(eventData.exception?.values?.[0].value).toEqual('pass');

  const count = await page.evaluate('window._errorCount');
  expect(count).toEqual(1);
});
