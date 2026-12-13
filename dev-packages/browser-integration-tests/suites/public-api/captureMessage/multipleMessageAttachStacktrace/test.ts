import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getMultipleMyTraceLightEnvelopeRequests } from '../../../../utils/helpers';

mytracelightTest(
  'should reject duplicate, back-to-back messages from captureMessage when it has stacktrace',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getMultipleMyTraceLightEnvelopeRequests<Event>(page, 5, { url });

    expect(eventData[0].message).toMatch(/Message no \d+/);
    expect(eventData[1].message).toMatch(/Message no \d+/);
    expect(eventData[2].message).toMatch('same message, same stacktrace');
    expect(eventData[3].message).toMatch('same message, different stacktrace');
    expect(eventData[4].message).toMatch('same message, different stacktrace');
  },
);
