import { PAGELOAD } from '@mytracelight/conventions/op';
import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, shouldSkipTracingTest, waitForTransactionRequest } from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest('should capture FP vital.', async ({ browserName, getLocalTestUrl, page }) => {
  // FP is not generated on webkit or firefox
  if (browserName !== 'chromium') {
    mytracelightTest.skip();
  }

  const url = await getLocalTestUrl({ testDir: __dirname });
  const pageloadPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === PAGELOAD);
  await page.goto(url);
  const eventData = envelopeRequestParser<Event>(await pageloadPromise);

  expect(eventData.measurements).toBeDefined();
  expect(eventData.measurements?.fp?.value).toBeDefined();

  const fpSpan = eventData.spans?.filter(({ description }) => description === 'first-paint')[0];

  expect(fpSpan).toBeDefined();
  expect(fpSpan?.op).toBe('browser.paint');
  expect(fpSpan?.parent_span_id).toBe(eventData.contexts?.trace?.span_id);
});

mytracelightTest('should capture FCP vital.', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const pageloadPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === PAGELOAD);
  await page.goto(url);
  const eventData = envelopeRequestParser<Event>(await pageloadPromise);

  expect(eventData.measurements).toBeDefined();
  expect(eventData.measurements?.fcp?.value).toBeDefined();

  const fcpSpan = eventData.spans?.filter(({ description }) => description === 'first-contentful-paint')[0];

  expect(fcpSpan).toBeDefined();
  expect(fcpSpan?.op).toBe('browser.paint');
  expect(fcpSpan?.parent_span_id).toBe(eventData.contexts?.trace?.span_id);
});
