import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getMultipleMyTraceLightEnvelopeRequests } from '../../../../utils/helpers';

mytracelightTest(
  'should capture recorded transactions as breadcrumbs for the following event sent',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const events = await getMultipleMyTraceLightEnvelopeRequests<Event>(page, 2, { url });

    const errorEvent = events.find(event => event.exception?.values?.[0].value === 'test_simple_breadcrumb_error')!;

    expect(errorEvent.breadcrumbs).toHaveLength(1);
    expect(errorEvent.breadcrumbs?.[0]).toMatchObject({
      category: 'mytracelight.event',
      event_id: expect.any(String),
      level: expect.any(String),
    });
  },
);
