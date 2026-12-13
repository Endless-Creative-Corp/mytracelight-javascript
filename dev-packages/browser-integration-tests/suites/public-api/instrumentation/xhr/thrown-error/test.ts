import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../../utils/helpers';

mytracelightTest(
  'should capture exceptions from XMLHttpRequest event handlers (e.g. onreadystatechange)',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);

    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'Error',
      value: 'xhr_error',
      mechanism: {
        type: 'auto.browser.browserapierrors.xhr.onreadystatechange',
        handled: false,
      },
      stacktrace: {
        frames: expect.any(Array),
      },
    });
  },
);
