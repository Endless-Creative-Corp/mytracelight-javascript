import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getMultipleMyTraceLightEnvelopeRequests } from '../../../../utils/helpers';

mytracelightTest('should create errors with stack traces for failing fetch calls', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const envelopes = await getMultipleMyTraceLightEnvelopeRequests<Event>(page, 3, { url, timeout: 10000 });
  const errorEvent = envelopes.find(event => !event.type)!;
  expect(errorEvent?.exception?.values?.[0].stacktrace?.frames?.length).toBeGreaterThan(0);
});
