import {
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE } from '@mytracelight/browser';
import { SEMANTIC_ATTRIBUTE_MYTRACELIGHT_CUSTOM_SPAN_NAME } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'sets the source to custom when updating the span name with MyTraceLight.updateSpanName',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const spans = collectStreamedSpans(page);
    const [pageloadSpan] = await waitForStreamedSpanAndTraceHeaderOnUrl(
      page,
      url,
      span => getSpanOp(span) === 'pageload',
    );
    await page.evaluate(() => (window as any).MyTraceLight.flush());

    const attributes = pageloadSpan.attributes;

    expect(attributes).toBeDefined();

    expect(pageloadSpan.attributes).toMatchObject({
      [MYTRACELIGHT_ORIGIN]: { type: 'string', value: 'auto.pageload.browser' },
      [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]: { type: 'integer', value: 1 },
      [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: { type: 'string', value: 'custom' },
      [MYTRACELIGHT_OP]: { type: 'string', value: 'pageload' },
    });

    expect(attributes[SEMANTIC_ATTRIBUTE_MYTRACELIGHT_CUSTOM_SPAN_NAME]).toBeUndefined();

    expect(pageloadSpan.name).toBe('new name');

    expect(getSpanOp(pageloadSpan)).toBe('pageload');
    expect(spans.filter(span => !span.is_segment).length).toBeGreaterThan(0);
    expect(pageloadSpan.attributes[MYTRACELIGHT_SEGMENT_NAME_SOURCE]?.value).toEqual('custom');
  },
);
