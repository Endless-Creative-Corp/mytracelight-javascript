import { MYTRACELIGHT_SEGMENT_NAME_SOURCE, MYTRACELIGHT_ORIGIN } from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE } from '@mytracelight/browser';
import { mytracelightTest } from '../../../../utils/fixtures';
import {
  envelopeRequestParser,
  shouldSkipTracingTest,
  waitForTransactionRequestOnUrl,
} from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'sends a transaction in an envelope with manual origin and custom source',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    const req = await waitForTransactionRequestOnUrl(page, url);
    const transaction = envelopeRequestParser(req);

    const attributes = transaction.contexts?.trace?.data;
    expect(attributes).toEqual({
      [MYTRACELIGHT_ORIGIN]: 'manual',
      [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]: 1,
      [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'custom',
    });

    expect(transaction.transaction_info?.source).toBe('custom');

    expect(transaction.transaction).toBe('parent_span');
    expect(transaction.spans).toBeDefined();
  },
);

mytracelightTest(
  'should report finished spans as children of the root transaction',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    const req = await waitForTransactionRequestOnUrl(page, url);
    const transaction = envelopeRequestParser(req);

    expect(transaction.spans).toHaveLength(1);

    const span_1 = transaction.spans?.[0];
    expect(span_1?.description).toBe('child_span');
    expect(span_1?.parent_span_id).toEqual(transaction?.contexts?.trace?.span_id);
    expect(span_1?.origin).toEqual('manual');
    expect(span_1?.data?.[MYTRACELIGHT_ORIGIN]).toEqual('manual');
  },
);
