import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../utils/helpers';

mytracelightTest('Instrumentation should capture errors in setInterval', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);

  expect(eventData.exception?.values).toHaveLength(1);
  expect(eventData.exception?.values?.[0]).toMatchObject({
    type: 'Error',
    value: 'setInterval_error',
    mechanism: {
      type: 'auto.browser.browserapierrors.setInterval',
      handled: false,
    },
    stacktrace: {
      frames: expect.any(Array),
    },
  });
});
