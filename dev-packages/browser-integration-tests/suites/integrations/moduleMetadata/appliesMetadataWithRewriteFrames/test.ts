import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../utils/helpers';

mytracelightTest(
  'should provide module_metadata on stack frames in beforeSend even though an event processor (rewriteFramesIntegration) modified the filename',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const errorEvent = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);
    expect(errorEvent?.extra?.['module_metadata_entries']).toEqual([{ foo: 'baz' }]);
  },
);
