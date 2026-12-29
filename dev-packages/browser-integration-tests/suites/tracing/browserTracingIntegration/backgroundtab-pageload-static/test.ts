import { PAGELOAD } from '@mytracelight/conventions/op';
import { MYTRACELIGHT_CANCELLATION_REASON } from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, shouldSkipTracingTest, waitForTransactionRequest } from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'should finish pageload transaction when the page goes background',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === PAGELOAD);

    await page.goto(url);
    await page.locator('#go-background').click();

    const pageloadTransaction = envelopeRequestParser(await pageloadPromise);

    expect(pageloadTransaction.contexts?.trace?.op).toBe(PAGELOAD);
    expect(pageloadTransaction.contexts?.trace?.status).toBe('cancelled');
    expect(pageloadTransaction.contexts?.trace?.data?.[MYTRACELIGHT_CANCELLATION_REASON]).toBe('document.hidden');
  },
);
