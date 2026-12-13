import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../../utils/helpers';

mytracelightTest('breadcrumbs listener should not fail with custom event', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  let error = undefined;
  page.on('pageerror', err => {
    error = err;
  });

  const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);
  expect(eventData.exception?.values).toHaveLength(1);
  expect(eventData.breadcrumbs).toBeUndefined();
  expect(error).toBeUndefined();
});
