import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getMultipleMyTraceLightEnvelopeRequests } from '../../../../utils/helpers';

mytracelightTest('capture user feedback when captureMessage is called', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const data = await getMultipleMyTraceLightEnvelopeRequests<Event>(page, 2, { url });

  expect(data).toHaveLength(2);

  const errorEvent = 'exception' in data[0] ? data[0] : data[1];
  const feedback = 'exception' in data[0] ? data[1] : data[0];

  expect(feedback.contexts).toEqual(
    expect.objectContaining({
      feedback: {
        message: 'This feedback should be attached associated with the captured message',
        contact_email: 'john@doe.com',
        associated_event_id: errorEvent.event_id,
        name: 'John Doe',
      },
    }),
  );
});
