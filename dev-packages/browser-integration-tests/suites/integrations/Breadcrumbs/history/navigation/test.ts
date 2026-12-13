import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/browser';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../../utils/helpers';

mytracelightTest('should record history changes as navigation breadcrumbs', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);

  expect(eventData.breadcrumbs).toEqual([
    {
      category: 'navigation',
      data: {
        from: '/index.html',
        to: '/foo',
      },
      timestamp: expect.any(Number),
    },
    {
      category: 'navigation',
      data: {
        from: '/foo',
        to: '/bar?a=1#fragment',
      },
      timestamp: expect.any(Number),
    },
    {
      category: 'navigation',
      data: {
        from: '/bar?a=1#fragment',
        to: '/[object%20Object]',
      },
      timestamp: expect.any(Number),
    },
    {
      category: 'navigation',
      data: {
        from: '/[object%20Object]',
        to: '/bar?a=1#fragment',
      },
      timestamp: expect.any(Number),
    },
  ]);
});
