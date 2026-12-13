import { SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE } from '@mytracelight/core';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../utils/helpers';
import { waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest('parses a string sample rate', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const [span] = await waitForStreamedSpanAndTraceHeaderOnUrl(page, url);

  expect(span.attributes[SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]).toEqual({ type: 'integer', value: 1 });
});
