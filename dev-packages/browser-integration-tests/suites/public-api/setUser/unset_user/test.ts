import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getMultipleMyTraceLightEnvelopeRequests } from '../../../../utils/helpers';

mytracelightTest('should unset user', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getMultipleMyTraceLightEnvelopeRequests<Event>(page, 3, { url });

  expect(eventData[0].message).toBe('no_user');

  // because user info is collected by default
  expect(eventData[0].sdk?.settings?.infer_ip).toBe('auto');

  expect(eventData[1].message).toBe('user');
  expect(eventData[1].user).toEqual({
    id: 'foo',
    ip_address: 'bar',
    other_key: 'baz',
  });

  expect(eventData[2].message).toBe('unset_user');

  // because user info is collected by default
  expect(eventData[2].sdk?.settings?.infer_ip).toBe('auto');
});
