import { UI_INTERACTION_CLICK } from '@mytracelight/conventions/op';
import {
  BROWSER_WEB_VITAL_INP_VALUE,
  MYTRACELIGHT_IS_LOCALHOST,
  MYTRACELIGHT_ORIGIN,
  MYTRACELIGHT_OP,
  UI_COMPONENT_NAME,
  BROWSER_WEB_VITAL_INP_TARGET,
  MYTRACELIGHT_EXCLUSIVE_TIME,
  BROWSER_WEB_VITAL_INP_INTERACTION_TYPE,
  BROWSER_WEB_VITAL_INP_INPUT_DELAY,
  BROWSER_WEB_VITAL_INP_PROCESSING_DURATION,
  BROWSER_WEB_VITAL_INP_PRESENTATION_DELAY,
  BROWSER_NAVIGATION_TYPE,
  MYTRACELIGHT_TRANSACTION,
  MYTRACELIGHT_SEGMENT_NAME,
  USER_AGENT_ORIGINAL,
  MYTRACELIGHT_PAGELOAD_SPAN_ID,
  MYTRACELIGHT_TRACE_LIFECYCLE,
  MYTRACELIGHT_SEGMENT_ID,
  MYTRACELIGHT_SDK_NAME,
  MYTRACELIGHT_SDK_VERSION,
  MYTRACELIGHT_ENVIRONMENT,
} from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { SDK_VERSION } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { hidePage, shouldSkipTracingTest } from '../../../../utils/helpers';
import {
  collectStreamedSpans,
  getSpanOp,
  getSpansFromEnvelope,
  waitForStreamedSpanEnvelope,
} from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

const supportedBrowsers = ['chromium'];

mytracelightTest(
  'captures INP with correct target name when navigation keeps DOM element',
  async ({ browserName, getLocalTestUrl, page }) => {
    if (!supportedBrowsers.includes(browserName)) {
      mytracelightTest.skip();
    }

    const spans = collectStreamedSpans(page);
    const url = await getLocalTestUrl({ testDir: __dirname });

    const spanEnvelopePromise = waitForStreamedSpanEnvelope(page, env =>
      getSpansFromEnvelope(env).some(span => getSpanOp(span) === UI_INTERACTION_CLICK),
    );

    await page.goto(url);

    // Simulating route change (keeping <nav> in DOM)
    await page.locator('[data-test-id=nav-link-keepDOM]').click();
    await expect(page.locator('.navigated')).toBeVisible();

    // Page hide to trigger INP
    await hidePage(page);

    const spanEnvelope = await spanEnvelopePromise;
    const envelopeHeader = spanEnvelope[0];
    const itemHeader = spanEnvelope[1][0][0];
    await page.evaluate(() => (window as any).MyTraceLight.flush());
    const inpSpans = spans.filter(span => getSpanOp(span) === UI_INTERACTION_CLICK);
    expect(inpSpans).toHaveLength(1);
    const [inpSpan] = inpSpans;

    const traceId = envelopeHeader.trace!.trace_id;
    expect(traceId).toMatch(/^[\da-f]{32}$/);

    expect(envelopeHeader).toEqual({
      sdk: { name: 'mytracelight.javascript.browser', version: SDK_VERSION },
      sent_at: expect.any(String),
      trace: {
        environment: 'production',
        public_key: 'public',
        sample_rand: expect.any(String),
        sample_rate: '1',
        sampled: 'true',
        trace_id: traceId,
      },
    });

    expect(itemHeader).toEqual({
      type: 'span',
      item_count: getSpansFromEnvelope(spanEnvelope).length,
      content_type: 'application/vnd.mytracelight.items.span.v2+json',
    });

    const inpValue = inpSpan.attributes[BROWSER_WEB_VITAL_INP_VALUE]?.value as number;
    expect(inpValue).toBeGreaterThan(0);

    const pageloadSpanId = inpSpan.parent_span_id;

    expect(inpSpan).toEqual({
      name: 'NavigationLink',
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
      trace_id: traceId,
      parent_span_id: expect.stringMatching(/^[\da-f]{16}$/),
      start_timestamp: expect.any(Number),
      end_timestamp: expect.any(Number),
      is_segment: false,
      status: 'ok',
      attributes: {
        [MYTRACELIGHT_IS_LOCALHOST]: { value: false, type: 'boolean' },
        [MYTRACELIGHT_ORIGIN]: { value: 'auto.ui.browser.inp', type: 'string' },
        [MYTRACELIGHT_OP]: { value: UI_INTERACTION_CLICK, type: 'string' },
        [UI_COMPONENT_NAME]: { value: 'NavigationLink', type: 'string' },
        [BROWSER_WEB_VITAL_INP_TARGET]: { value: 'body > nav#navigation > NavigationLink', type: 'string' },
        [MYTRACELIGHT_EXCLUSIVE_TIME]: { value: inpValue, type: expect.stringMatching(/^(integer)|(double)$/) },
        [BROWSER_WEB_VITAL_INP_VALUE]: { value: inpValue, type: expect.stringMatching(/^(integer)|(double)$/) },
        [BROWSER_WEB_VITAL_INP_INTERACTION_TYPE]: { value: 'click', type: 'string' },
        [BROWSER_WEB_VITAL_INP_INPUT_DELAY]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_WEB_VITAL_INP_PROCESSING_DURATION]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_WEB_VITAL_INP_PRESENTATION_DELAY]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_NAVIGATION_TYPE]: { value: 'navigate', type: 'string' },
        [MYTRACELIGHT_TRANSACTION]: { value: 'test-url', type: 'string' },
        [MYTRACELIGHT_SEGMENT_NAME]: { value: 'test-url', type: 'string' },
        [USER_AGENT_ORIGINAL]: { value: expect.stringContaining('Chrome'), type: 'string' },
        [MYTRACELIGHT_PAGELOAD_SPAN_ID]: { value: pageloadSpanId, type: 'string' },
        [MYTRACELIGHT_TRACE_LIFECYCLE]: { value: 'stream', type: 'string' },
        [MYTRACELIGHT_SEGMENT_ID]: { value: pageloadSpanId, type: 'string' },
        [MYTRACELIGHT_SDK_NAME]: { value: 'mytracelight.javascript.browser', type: 'string' },
        [MYTRACELIGHT_SDK_VERSION]: { value: SDK_VERSION, type: 'string' },
        [MYTRACELIGHT_ENVIRONMENT]: { value: 'production', type: 'string' },
      },
    });
  },
);

mytracelightTest(
  'captures INP with unknown target name when navigation removes element from DOM',
  async ({ browserName, getLocalTestUrl, page }) => {
    if (!supportedBrowsers.includes(browserName)) {
      mytracelightTest.skip();
    }

    const spans = collectStreamedSpans(page);
    const url = await getLocalTestUrl({ testDir: __dirname });

    const spanEnvelopePromise = waitForStreamedSpanEnvelope(page, env =>
      getSpansFromEnvelope(env).some(span => getSpanOp(span) === UI_INTERACTION_CLICK),
    );

    await page.goto(url);

    // Simulating route change (also changing <nav> in DOM)
    await page.locator('[data-test-id=nav-link-changeDOM]').click();
    await expect(page.locator('.navigated')).toBeVisible();

    // Page hide to trigger INP
    await hidePage(page);

    const spanEnvelope = await spanEnvelopePromise;
    const envelopeHeader = spanEnvelope[0];
    const itemHeader = spanEnvelope[1][0][0];
    await page.evaluate(() => (window as any).MyTraceLight.flush());
    const inpSpans = spans.filter(span => getSpanOp(span) === UI_INTERACTION_CLICK);
    expect(inpSpans).toHaveLength(1);
    const [inpSpan] = inpSpans;

    const traceId = envelopeHeader.trace!.trace_id;
    expect(traceId).toMatch(/^[\da-f]{32}$/);

    expect(envelopeHeader).toEqual({
      sdk: { name: 'mytracelight.javascript.browser', version: SDK_VERSION },
      sent_at: expect.any(String),
      trace: {
        environment: 'production',
        public_key: 'public',
        sample_rand: expect.any(String),
        sample_rate: '1',
        sampled: 'true',
        trace_id: traceId,
      },
    });

    expect(itemHeader).toEqual({
      type: 'span',
      item_count: getSpansFromEnvelope(spanEnvelope).length,
      content_type: 'application/vnd.mytracelight.items.span.v2+json',
    });

    const inpValue = inpSpan.attributes[BROWSER_WEB_VITAL_INP_VALUE]?.value as number;
    expect(inpValue).toBeGreaterThan(0);

    const pageloadSpanId = inpSpan.parent_span_id;

    expect(inpSpan).toEqual({
      name: 'Click',
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      parent_span_id: expect.stringMatching(/^[\da-f]{16}$/),
      start_timestamp: expect.any(Number),
      end_timestamp: expect.any(Number),
      is_segment: false,
      status: 'ok',
      attributes: {
        [MYTRACELIGHT_IS_LOCALHOST]: { value: false, type: 'boolean' },
        [MYTRACELIGHT_ORIGIN]: { value: 'auto.ui.browser.inp', type: 'string' },
        [MYTRACELIGHT_OP]: { value: UI_INTERACTION_CLICK, type: 'string' },
        [BROWSER_WEB_VITAL_INP_TARGET]: { value: 'body > nav#navigation > NavigationLink', type: 'string' },
        [MYTRACELIGHT_EXCLUSIVE_TIME]: { value: inpValue, type: expect.stringMatching(/^(integer)|(double)$/) },
        [BROWSER_WEB_VITAL_INP_VALUE]: { value: inpValue, type: expect.stringMatching(/^(integer)|(double)$/) },
        [BROWSER_WEB_VITAL_INP_INTERACTION_TYPE]: { value: 'click', type: 'string' },
        [BROWSER_WEB_VITAL_INP_INPUT_DELAY]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_WEB_VITAL_INP_PROCESSING_DURATION]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_WEB_VITAL_INP_PRESENTATION_DELAY]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_NAVIGATION_TYPE]: { value: 'navigate', type: 'string' },
        [MYTRACELIGHT_TRANSACTION]: { value: 'test-url', type: 'string' },
        [MYTRACELIGHT_SEGMENT_NAME]: { value: 'test-url', type: 'string' },
        [USER_AGENT_ORIGINAL]: { value: expect.stringContaining('Chrome'), type: 'string' },
        [MYTRACELIGHT_PAGELOAD_SPAN_ID]: { value: pageloadSpanId, type: 'string' },
        [MYTRACELIGHT_TRACE_LIFECYCLE]: { value: 'stream', type: 'string' },
        [MYTRACELIGHT_SEGMENT_ID]: { value: pageloadSpanId, type: 'string' },
        [MYTRACELIGHT_SDK_NAME]: { value: 'mytracelight.javascript.browser', type: 'string' },
        [MYTRACELIGHT_SDK_VERSION]: { value: SDK_VERSION, type: 'string' },
        [MYTRACELIGHT_ENVIRONMENT]: { value: 'production', type: 'string' },
      },
    });
  },
);
