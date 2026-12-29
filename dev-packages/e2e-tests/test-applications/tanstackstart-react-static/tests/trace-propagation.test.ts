import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@mytracelight-internal/test-utils';

test.describe('Trace propagation', () => {
  test('should inject metatags in ssr pageload', async ({ page }) => {
    await page.goto('/');

    const mytracelightTraceContent = await page.getAttribute('meta[name="mytracelight-trace"]', 'content');
    expect(mytracelightTraceContent).toBeDefined();
    expect(mytracelightTraceContent).toMatch(/^[a-f0-9]{32}-[a-f0-9]{16}-[01]$/);

    const baggageContent = await page.getAttribute('meta[name="baggage"]', 'content');
    expect(baggageContent).toBeDefined();
    expect(baggageContent).toContain('mytracelight-environment=qa');
    expect(baggageContent).toContain('mytracelight-public_key=');
    expect(baggageContent).toContain('mytracelight-trace_id=');
    expect(baggageContent).toContain('mytracelight-sampled=');
  });

  test('should have trace connection between server and client', async ({ page }) => {
    const serverTxPromise = waitForTransaction('tanstackstart-react-static', transactionEvent => {
      return transactionEvent?.contexts?.trace?.op === 'http.server' && transactionEvent?.transaction === 'GET /';
    });

    const clientTxPromise = waitForTransaction('tanstackstart-react-static', transactionEvent => {
      return transactionEvent?.contexts?.trace?.op === 'pageload' && transactionEvent?.transaction === '/';
    });

    await page.goto('/');

    const serverTx = await serverTxPromise;
    const clientTx = await clientTxPromise;

    expect(clientTx.contexts?.trace?.trace_id).toBe(serverTx.contexts?.trace?.trace_id);
  });
});
