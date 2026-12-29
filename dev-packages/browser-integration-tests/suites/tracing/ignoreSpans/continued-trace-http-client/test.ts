import { expect } from '@playwright/test';
import type { ClientReport } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import {
  envelopeRequestParser,
  hidePage,
  shouldSkipTracingTest,
  waitForClientReportRequest,
  waitForTracingHeadersOnUrl,
} from '../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'ignoring an outgoing HTTP span preserves the positive sampling decision of a continued trace',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    const clientReportPromise = waitForClientReportRequest(page);
    const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://mytracelight-test-external.io');
    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');

    await page.goto(url);

    const [{ baggage, mytracelightTrace }, pageloadSpan] = await Promise.all([
      tracingHeadersPromise,
      pageloadSpanPromise,
    ]);
    expect(pageloadSpan.is_segment).toBe(true);
    expect(pageloadSpan.trace_id).toBe('12345678901234567890123456789012');
    expect(mytracelightTrace).toBe(`12345678901234567890123456789012-${pageloadSpan.span_id}-1`);
    expect(baggage).toEqual(
      'mytracelight-trace_id=12345678901234567890123456789012,mytracelight-sample_rate=1,mytracelight-sampled=true,mytracelight-public_key=public,mytracelight-sample_rand=0.5',
    );

    await hidePage(page);
    const clientReport = envelopeRequestParser<ClientReport>(await clientReportPromise);
    expect(clientReport.discarded_events).toEqual([{ category: 'span', quantity: 1, reason: 'ignored' }]);
  },
);
