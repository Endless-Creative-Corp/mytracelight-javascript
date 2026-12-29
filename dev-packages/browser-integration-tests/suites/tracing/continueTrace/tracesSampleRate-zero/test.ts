import { expect } from '@playwright/test';
import { parseBaggageHeader } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import {
  countEnvelopes,
  eventAndTraceHeaderRequestParser,
  shouldSkipTracingTest,
  waitForErrorRequest,
  waitForTransactionRequest,
} from '../../../../utils/helpers';
import { waitForStreamedSpanAndTraceHeader } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

const SAMPLED_TRACE_ID = '12345678901234567890123456789012';
const SAMPLED_SPAN_ID = '1234567890123456';
const UNSAMPLED_TRACE_ID = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const DEFERRED_TRACE_ID = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

for (const lifecycle of ['stream', 'static'] as const) {
  mytracelightTest.describe(`traceLifecycle: ${lifecycle}`, () => {
    mytracelightTest.beforeEach(async ({ page }) => {
      await page.addInitScript(lifecycle => {
        (window as any)._testTraceLifecycle = lifecycle;
      }, lifecycle);
      await page.route('http://mytracelight-test-site.example/**', route => {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
      });
    });

    mytracelightTest(
      'continueTrace honors a positive incoming sampling decision over tracesSampleRate=0',
      async ({ getLocalTestUrl, page }) => {
        const url = await getLocalTestUrl({ testDir: __dirname });
        const outgoingRequestPromise = page.waitForRequest('http://mytracelight-test-site.example/**');

        // The incoming DSC is frozen as-is.
        const expectedTraceHeader = {
          trace_id: SAMPLED_TRACE_ID,
          sample_rate: '1',
          sampled: 'true',
          public_key: 'public',
          sample_rand: '0.42',
        };

        if (lifecycle === 'stream') {
          const spanPromise = waitForStreamedSpanAndTraceHeader(
            page,
            span => span.is_segment && span.name === 'continued-sampled',
          );
          await page.goto(url);
          await page.locator('#sampled').click();
          const [span, traceHeader] = await spanPromise;

          expect(span).toMatchObject({ trace_id: SAMPLED_TRACE_ID, parent_span_id: SAMPLED_SPAN_ID });
          expect(traceHeader).toEqual(expectedTraceHeader);
        } else {
          const transactionPromise = waitForTransactionRequest(
            page,
            event => event.transaction === 'continued-sampled',
          );
          await page.goto(url);
          await page.locator('#sampled').click();
          const [transaction, traceHeader] = eventAndTraceHeaderRequestParser(await transactionPromise);

          expect(transaction.contexts?.trace).toMatchObject({
            trace_id: SAMPLED_TRACE_ID,
            parent_span_id: SAMPLED_SPAN_ID,
          });
          expect(traceHeader).toEqual(expectedTraceHeader);
        }

        const headers = await (await outgoingRequestPromise).allHeaders();
        expect(headers['mytracelight-trace']).toMatch(new RegExp(`^${SAMPLED_TRACE_ID}-[a-f0-9]{16}-1$`));
        expect(parseBaggageHeader(headers['baggage'])).toEqual({
          'mytracelight-trace_id': SAMPLED_TRACE_ID,
          'mytracelight-sample_rate': '1',
          'mytracelight-sampled': 'true',
          'mytracelight-public_key': 'public',
          'mytracelight-sample_rand': '0.42',
        });
      },
    );

    for (const { button, traceId } of [
      { button: 'deferred', traceId: DEFERRED_TRACE_ID },
      { button: 'unsampled', traceId: UNSAMPLED_TRACE_ID },
    ]) {
      mytracelightTest(
        `continueTrace does not emit a span for the ${button} incoming trace with tracesSampleRate=0`,
        async ({ getLocalTestUrl, page }) => {
          const url = await getLocalTestUrl({ testDir: __dirname });
          const outgoingRequestPromise = page.waitForRequest('http://mytracelight-test-site.example/**');
          await page.goto(url);

          const errorPromise = waitForErrorRequest(page);
          const segmentEnvelopeCount = countEnvelopes(page, { envelopeType: ['span', 'transaction'], timeout: 2000 });
          await page.locator(`#${button}`).click();

          const [errorEvent, traceHeader] = eventAndTraceHeaderRequestParser(await errorPromise);
          expect(errorEvent.contexts?.trace?.trace_id).toBe(traceId);
          expect(traceHeader).toEqual({
            trace_id: traceId,
            public_key: 'public',
            environment: 'production',
            transaction: `continued-${button}`,
            sampled: 'false',
            sample_rate: '0',
            sample_rand: expect.stringMatching(/^0\.\d+$/),
          });

          const headers = await (await outgoingRequestPromise).allHeaders();
          expect(headers['mytracelight-trace']).toMatch(new RegExp(`^${traceId}-[a-f0-9]{16}-0$`));
          expect(parseBaggageHeader(headers['baggage'])).toEqual({
            'mytracelight-trace_id': traceId,
            'mytracelight-public_key': 'public',
            'mytracelight-environment': 'production',
            'mytracelight-transaction': `continued-${button}`,
            'mytracelight-sampled': 'false',
            'mytracelight-sample_rate': '0',
            'mytracelight-sample_rand': traceHeader?.sample_rand,
          });

          await page.evaluate(() => (window as any).MyTraceLight.flush());
          expect(await segmentEnvelopeCount).toBe(0);
        },
      );
    }
  });
}
