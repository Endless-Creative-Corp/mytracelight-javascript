import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@mytracelight-internal/test-utils';
import { APP_NAME } from '../constants';

test.describe('Trace propagation', () => {
  test('should inject metatags in ssr pageload', async ({ page }) => {
    await page.goto(`/`);
    const mytracelightTraceContent = await page.getAttribute('meta[name="mytracelight-trace"]', 'content');
    expect(mytracelightTraceContent).toBeDefined();
    expect(mytracelightTraceContent).toMatch(/^[a-f0-9]{32}-[a-f0-9]{16}-[01]$/);
    const baggageContent = await page.getAttribute('meta[name="baggage"]', 'content');
    expect(baggageContent).toBeDefined();
    expect(baggageContent).toContain('mytracelight-environment=qa');
    expect(baggageContent).toContain('mytracelight-public_key=');
    expect(baggageContent).toContain('mytracelight-trace_id=');
    expect(baggageContent).toContain('mytracelight-transaction=');
    expect(baggageContent).toContain('mytracelight-sampled=');
  });

  test('should have trace connection', async ({ page }) => {
    const serverTxPromise = waitForTransaction(APP_NAME, async transactionEvent => {
      return transactionEvent.transaction === 'GET /';
    });

    const clientTxPromise = waitForTransaction(APP_NAME, async transactionEvent => {
      return transactionEvent.transaction === '/';
    });

    await page.goto(`/`);
    const serverTx = await serverTxPromise;
    const clientTx = await clientTxPromise;

    expect(clientTx.contexts?.trace?.trace_id).toEqual(serverTx.contexts?.trace?.trace_id);

    const requestHandlerSpan = serverTx.spans?.find(span => span.op === 'handler');

    expect(requestHandlerSpan).toBeDefined();
    expect(clientTx.contexts?.trace?.parent_span_id).toBe(requestHandlerSpan?.span_id);
  });

  test('should not have trace connection for prerendered pages', async ({ page }) => {
    await page.goto('/performance/static');

    const mytracelightTraceElement = await page.$('meta[name="mytracelight-trace"]');
    expect(mytracelightTraceElement).toBeNull();
  });
});
