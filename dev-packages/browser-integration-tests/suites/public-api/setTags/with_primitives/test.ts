import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../utils/helpers';

mytracelightTest('should set primitive tags', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);

  expect(eventData.message).toBe('primitive_tags');
  expect(eventData.tags).toMatchObject({
    tag_1: 'foo',
    tag_2: 3.141592653589793,
    tag_3: false,
    tag_4: null,
    tag_6: -1,
  });
});
