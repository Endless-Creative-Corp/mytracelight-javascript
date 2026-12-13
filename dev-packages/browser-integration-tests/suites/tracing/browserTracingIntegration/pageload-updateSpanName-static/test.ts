import { SENTRY_SEGMENT_NAME_SOURCE, SENTRY_OP, SENTRY_ORIGIN } from '@sentry/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE } from '@mytracelight/browser';
import { type Event, SEMANTIC_ATTRIBUTE_MYTRACELIGHT_CUSTOM_SPAN_NAME } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest, shouldSkipTracingTest } from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'sets the source to custom when updating the transaction name with MyTraceLight.updateSpanName',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);

    const traceContextData = eventData.contexts?.trace?.data;

    expect(traceContextData).toBeDefined();

    expect(traceContextData).toMatchObject({
      [SENTRY_ORIGIN]: 'auto.pageload.browser',
      [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]: 1,
      [SENTRY_SEGMENT_NAME_SOURCE]: 'custom',
      [SENTRY_OP]: 'pageload',
    });

    expect(traceContextData![SEMANTIC_ATTRIBUTE_MYTRACELIGHT_CUSTOM_SPAN_NAME]).toBeUndefined();

    expect(eventData.transaction).toBe('new name');

    expect(eventData.contexts?.trace?.op).toBe('pageload');
    expect(eventData.spans?.length).toBeGreaterThan(0);
    expect(eventData.transaction_info?.source).toEqual('custom');
  },
);
