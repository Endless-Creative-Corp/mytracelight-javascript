import { expect } from '@playwright/test';
import { MYTRACELIGHT_LINK_TYPE } from '@mytracelight/conventions/attributes';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { envelopeRequestParser, shouldSkipTracingTest, waitForTransactionRequest } from '../../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'adds link between hard page reloads when opting into sessionStorage',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageload1TraceContext = await mytracelightTest.step('First pageload', async () => {
      const pageloadRequestPromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'pageload');
      await page.goto(url);
      const pageload1Event = envelopeRequestParser(await pageloadRequestPromise);
      const pageload1TraceContext = pageload1Event.contexts?.trace;
      expect(pageload1TraceContext).toBeDefined();
      expect(pageload1TraceContext?.links).toBeUndefined();
      return pageload1TraceContext;
    });

    const pageload2Event = await mytracelightTest.step('Hard page reload', async () => {
      const pageload2RequestPromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'pageload');
      await page.reload();
      return envelopeRequestParser(await pageload2RequestPromise);
    });

    expect(pageload2Event.contexts?.trace?.links).toEqual([
      {
        trace_id: pageload1TraceContext?.trace_id,
        span_id: pageload1TraceContext?.span_id,
        sampled: true,
        attributes: { [MYTRACELIGHT_LINK_TYPE]: 'previous_trace' },
      },
    ]);

    expect(pageload1TraceContext?.trace_id).not.toEqual(pageload2Event.contexts?.trace?.trace_id);
  },
);
