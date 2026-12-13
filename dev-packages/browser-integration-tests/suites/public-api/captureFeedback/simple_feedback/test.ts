import { expect } from '@playwright/test';
import type { FeedbackEvent } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../utils/helpers';

mytracelightTest('should capture simple user feedback', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstMyTraceLightEnvelopeRequest<FeedbackEvent>(page, url);

  expect(eventData.contexts).toMatchObject(
    expect.objectContaining({
      feedback: {
        contact_email: 'test_email',
        message: 'test_comments',
        name: 'test_name',
      },
    }),
  );
});
