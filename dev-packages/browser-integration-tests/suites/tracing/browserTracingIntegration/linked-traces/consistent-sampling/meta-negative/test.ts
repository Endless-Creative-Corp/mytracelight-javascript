import { expect } from '@playwright/test';
import type { ClientReport, SerializedStreamedSpan } from '@mytracelight/core';
import { extractTraceparentData, parseBaggageHeader } from '@mytracelight/core';
import { mytracelightTest } from '../../../../../../utils/fixtures';
import {
  envelopeRequestParser,
  hidePage,
  shouldSkipTracingTest,
  waitForClientReportRequest,
  waitForTracingHeadersOnUrl,
} from '../../../../../../utils/helpers';
import { observeStreamedSpan } from '../../../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

const metaTagSampleRand = 0.9;
const metaTagSampleRate = 0.2;
const metaTagTraceId = '12345678901234567890123456789012';

mytracelightTest.describe('When `consistentTraceSampling` is `true` and page contains <meta> tags', () => {
  mytracelightTest(
    'Continues negative sampling decision from meta tag across all traces and downstream propagations',
    async ({ getLocalTestUrl, page }) => {
      const url = await getLocalTestUrl({ testDir: __dirname });

      const spansReceived: SerializedStreamedSpan[] = [];
      observeStreamedSpan(page, span => {
        spansReceived.push(span);
        return false;
      });

      const clientReportPromise = waitForClientReportRequest(page);

      await mytracelightTest.step('Initial pageload', async () => {
        await page.goto(url);
        expect(spansReceived).toHaveLength(0);
      });

      await mytracelightTest.step('Custom instrumented button click', async () => {
        await page.locator('#btn1').click();
        expect(spansReceived).toHaveLength(0);
      });

      await mytracelightTest.step('Navigation', async () => {
        await page.goto(`${url}#foo`);
        expect(spansReceived).toHaveLength(0);
      });

      await mytracelightTest.step('Make fetch request', async () => {
        const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://mytracelight-test-external.io');

        await page.locator('#btn2').click();
        const { baggage, mytracelightTrace } = await tracingHeadersPromise;

        expect(mytracelightTrace).toBeDefined();
        expect(baggage).toBeDefined();

        expect(extractTraceparentData(mytracelightTrace)).toEqual({
          traceId: expect.not.stringContaining(metaTagTraceId),
          parentSpanId: expect.stringMatching(/^[\da-f]{16}$/),
          parentSampled: false,
        });

        expect(parseBaggageHeader(baggage)).toEqual({
          'mytracelight-environment': 'production',
          'mytracelight-public_key': 'public',
          'mytracelight-sample_rand': `${metaTagSampleRand}`,
          'mytracelight-sample_rate': `${metaTagSampleRate}`,
          'mytracelight-sampled': 'false',
          'mytracelight-trace_id': expect.not.stringContaining(metaTagTraceId),
          'mytracelight-transaction': 'custom root span 2',
        });

        expect(spansReceived).toHaveLength(0);
      });

      await mytracelightTest.step('Client report', async () => {
        await hidePage(page);
        const clientReport = envelopeRequestParser<ClientReport>(await clientReportPromise);
        expect(clientReport).toEqual({
          timestamp: expect.any(Number),
          discarded_events: [
            {
              category: 'span',
              quantity: expect.any(Number),
              reason: 'sample_rate',
            },
          ],
        });
        // exact number depends on performance observer emissions
        expect(clientReport.discarded_events[0].quantity).toBeGreaterThanOrEqual(10);
      });

      await page.evaluate(() => (window as any).MyTraceLight.flush());
      expect(spansReceived).toHaveLength(0);
    },
  );
});
