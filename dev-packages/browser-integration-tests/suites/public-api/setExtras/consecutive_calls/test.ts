import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../utils/helpers';

mytracelightTest('should set extras from multiple consecutive calls', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);

  expect(eventData.message).toBe('consecutive_calls');
  expect(eventData.extra).toMatchObject({
    extra: [],
    Infinity: 2,
    null: '[Infinity]',
    obj: { foo: ['bar', 'baz', 1] },
  });
});
