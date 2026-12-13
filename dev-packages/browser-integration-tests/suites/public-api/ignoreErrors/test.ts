import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../utils/fixtures';
import { getMultipleMyTraceLightEnvelopeRequests } from '../../../utils/helpers';

mytracelightTest('should allow to ignore specific errors', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const events = await getMultipleMyTraceLightEnvelopeRequests<Event>(page, 2, { url });

  expect(events[0].exception?.values?.[0].type).toEqual('Error');
  expect(events[0].exception?.values?.[0].value).toEqual('foo');
  expect(events[1].exception?.values?.[0].type).toEqual('Error');
  expect(events[1].exception?.values?.[0].value).toEqual('bar');

  const count = await page.evaluate('window._errorCount');
  expect(count).toEqual(2);
});
