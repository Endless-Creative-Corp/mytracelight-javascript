import { MYTRACELIGHT_LINK_TYPE } from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import {
  SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE,
  extractTraceparentData,
  parseBaggageHeader,
} from '@mytracelight/core';
import { mytracelightTest } from '../../../../../../utils/fixtures';
import { shouldSkipTracingTest, waitForTracingHeadersOnUrl } from '../../../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpanEnvelope } from '../../../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest.describe('When `consistentTraceSampling` is `true`', () => {
  mytracelightTest('continues sampling decision from initial pageload span', async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const { pageloadSpan, pageloadSampleRand } = await mytracelightTest.step('Initial pageload', async () => {
      const pageloadEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'pageload'),
      );
      await page.goto(url);

      const envelope = await pageloadEnvelopePromise;
      const pageloadSampleRand = Number(envelope[0].trace?.sample_rand);
      const pageloadSpan = envelope[1][0][1].items.find(s => getSpanOp(s) === 'pageload')!;

      expect(pageloadSpan.attributes[SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]?.value).toBe(1);
      expect(Number.isNaN(pageloadSampleRand)).toBe(false);
      expect(pageloadSampleRand).toBeGreaterThanOrEqual(0);
      expect(pageloadSampleRand).toBeLessThanOrEqual(1);

      return { pageloadSpan, pageloadSampleRand };
    });

    const customTraceSpan = await mytracelightTest.step('Custom trace', async () => {
      const customEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'custom'),
      );
      await page.locator('#btn1').click();
      const envelope = await customEnvelopePromise;
      const span = envelope[1][0][1].items.find(s => getSpanOp(s) === 'custom')!;

      expect(span.trace_id).not.toEqual(pageloadSpan.trace_id);
      // although we "continue the trace" from pageload, this is actually a root span,
      // so there must not be a parent span id
      expect(span.parent_span_id).toBeUndefined();

      expect(Number(envelope[0].trace?.sample_rand)).toBe(pageloadSampleRand);

      return span;
    });

    await mytracelightTest.step('Navigation', async () => {
      const navigationEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'navigation'),
      );
      await page.goto(`${url}#foo`);
      const envelope = await navigationEnvelopePromise;
      const navSpan = envelope[1][0][1].items.find(s => getSpanOp(s) === 'navigation')!;

      expect(navSpan.trace_id).not.toEqual(customTraceSpan.trace_id);
      expect(navSpan.trace_id).not.toEqual(pageloadSpan.trace_id);

      expect(navSpan.links).toEqual([
        {
          trace_id: customTraceSpan.trace_id,
          span_id: customTraceSpan.span_id,
          sampled: true,
          attributes: {
            [MYTRACELIGHT_LINK_TYPE]: {
              type: 'string',
              value: 'previous_trace',
            },
          },
        },
      ]);
      expect(navSpan.parent_span_id).toBeUndefined();

      expect(Number(envelope[0].trace?.sample_rand)).toBe(pageloadSampleRand);
    });
  });

  mytracelightTest('Propagates continued sampling decision to outgoing requests', async ({ page, getLocalTestUrl }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const { pageloadSpan, pageloadSampleRand } = await mytracelightTest.step('Initial pageload', async () => {
      const pageloadEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'pageload'),
      );
      await page.goto(url);

      const envelope = await pageloadEnvelopePromise;
      const pageloadSampleRand = Number(envelope[0].trace?.sample_rand);

      expect(pageloadSampleRand).toBeGreaterThanOrEqual(0);
      expect(pageloadSampleRand).toBeLessThanOrEqual(1);
      expect(Number.isNaN(pageloadSampleRand)).toBe(false);

      const pageloadSpan = envelope[1][0][1].items.find(s => getSpanOp(s) === 'pageload')!;

      expect(pageloadSpan.attributes[SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]?.value).toBe(1);

      return { pageloadSpan, pageloadSampleRand };
    });

    await mytracelightTest.step('Make fetch request', async () => {
      const fetchEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'custom'),
      );
      const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://mytracelight-test-external.io');

      await page.locator('#btn2').click();

      const { baggage, mytracelightTrace } = await tracingHeadersPromise;
      const fetchEnvelope = await fetchEnvelopePromise;

      const fetchTraceSampleRand = Number(fetchEnvelope[0].trace?.sample_rand);
      const fetchTraceSpans = fetchEnvelope[1][0][1].items;
      const fetchTraceSpan = fetchTraceSpans.find(s => getSpanOp(s) === 'custom')!;
      const httpClientSpan = fetchTraceSpans.find(s => getSpanOp(s) === 'http.client');

      expect(fetchTraceSampleRand).toBe(pageloadSampleRand);

      expect(fetchTraceSpan.attributes[SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]?.value).toEqual(
        pageloadSpan.attributes[SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]?.value,
      );
      expect(fetchTraceSpan.trace_id).not.toEqual(pageloadSpan.trace_id);

      expect(mytracelightTrace).toBeDefined();
      expect(baggage).toBeDefined();

      expect(extractTraceparentData(mytracelightTrace)).toEqual({
        traceId: fetchTraceSpan.trace_id,
        parentSpanId: httpClientSpan?.span_id,
        parentSampled: true,
      });

      expect(parseBaggageHeader(baggage)).toEqual({
        'mytracelight-environment': 'production',
        'mytracelight-public_key': 'public',
        'mytracelight-sample_rand': `${pageloadSampleRand}`,
        'mytracelight-sample_rate': '1',
        'mytracelight-sampled': 'true',
        'mytracelight-trace_id': fetchTraceSpan.trace_id,
        'mytracelight-transaction': 'custom root span 2',
      });
    });
  });
});
