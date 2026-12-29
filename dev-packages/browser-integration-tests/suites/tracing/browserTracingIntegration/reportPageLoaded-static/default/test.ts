import {
  MYTRACELIGHT_IDLE_SPAN_FINISH_REASON,
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE } from '@mytracelight/browser';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { envelopeRequestParser, shouldSkipTracingTest, waitForTransactionRequest } from '../../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'waits for MyTraceLight.reportPageLoaded() to be called when `enableReportPageLoaded` is true',
  async ({ getLocalTestUrl, page }) => {
    const pageloadEventPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === 'pageload');

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const eventData = envelopeRequestParser(await pageloadEventPromise);

    const traceContextData = eventData.contexts?.trace?.data;
    const spanDurationSeconds = eventData.timestamp! - eventData.start_timestamp!;

    expect(traceContextData).toMatchObject({
      [MYTRACELIGHT_ORIGIN]: 'auto.pageload.browser',
      [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]: 1,
      [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url',
      [MYTRACELIGHT_OP]: 'pageload',
      [MYTRACELIGHT_IDLE_SPAN_FINISH_REASON]: 'reportPageLoaded',
    });

    // We wait for 2.5 seconds before calling MyTraceLight.reportPageLoaded(). The span starts at navigation start,
    // but the timeout only starts once the bundle has executed, so allow generous upper headroom for slow CI.
    expect(spanDurationSeconds).toBeGreaterThan(2);
    expect(spanDurationSeconds).toBeLessThan(4);
  },
);
