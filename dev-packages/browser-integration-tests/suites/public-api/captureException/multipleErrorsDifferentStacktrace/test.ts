import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getMultipleMyTraceLightEnvelopeRequests } from '../../../../utils/helpers';

mytracelightTest('should not reject back-to-back errors with different stack traces', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getMultipleMyTraceLightEnvelopeRequests<Event>(page, 3, { url });

  // NOTE: regex because exact error message differs per-browser
  expect(eventData[0].exception?.values?.[0].value).toMatch(/baz/);
  expect(eventData[0].exception?.values?.[0].type).toMatch('ReferenceError');
  expect(eventData[1].exception?.values?.[0].value).toMatch(/baz/);
  expect(eventData[1].exception?.values?.[0].type).toMatch('ReferenceError');
  expect(eventData[2].exception?.values?.[0].value).toMatch(/baz/);
  expect(eventData[2].exception?.values?.[0].type).toMatch('ReferenceError');
});
