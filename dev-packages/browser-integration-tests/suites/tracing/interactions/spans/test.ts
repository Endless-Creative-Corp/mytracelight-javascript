import { expect } from '@playwright/test';
import { SDK_VERSION } from '@mytracelight/core';
import {
  MYTRACELIGHT_IS_LOCALHOST,
  CULTURE_CALENDAR,
  CULTURE_LOCALE,
  CULTURE_TIMEZONE,
  URL_FULL,
  BROWSER_WEB_VITAL_INP_TARGET,
  MYTRACELIGHT_IDLE_SPAN_FINISH_REASON,
  MYTRACELIGHT_SEGMENT_ID,
  MYTRACELIGHT_SEGMENT_NAME,
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  MYTRACELIGHT_SDK_NAME,
  MYTRACELIGHT_SDK_VERSION,
  MYTRACELIGHT_TRACE_LIFECYCLE,
  USER_AGENT_ORIGINAL,
  URL_PATH,
  MYTRACELIGHT_ENVIRONMENT,
  MYTRACELIGHT_SDK_INTEGRATIONS,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'captures streamed interaction span tree. @firefox',
  async ({ browserName, getLocalTestUrl, page }) => {
    const supportedBrowsers = ['chromium', 'firefox'];

    mytracelightTest.skip(!supportedBrowsers.includes(browserName));
    const url = await getLocalTestUrl({ testDir: __dirname });

    const spans = collectStreamedSpans(page);
    const interactionPromise = waitForStreamedSpan(
      page,
      span => span.is_segment && getSpanOp(span) === 'ui.action.click',
    );

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');

    await page.goto(url);

    // wait for pageload span to finish before clicking the interaction button
    const pageloadSpan = await pageloadSpanPromise;

    await page.locator('[data-test-id=interaction-button]').click();
    await page.locator('.clicked[data-test-id=interaction-button]').isVisible();

    const interactionSegmentSpan = await interactionPromise;
    await page.evaluate(() => (window as any).MyTraceLight.flush());
    const interactionSpanTree = spans.filter(
      span =>
        span.span_id === interactionSegmentSpan.span_id ||
        span.attributes[MYTRACELIGHT_SEGMENT_ID]?.value === interactionSegmentSpan.span_id,
    );

    expect(interactionSegmentSpan).toEqual({
      attributes: {
        [MYTRACELIGHT_IS_LOCALHOST]: { value: false, type: 'boolean' },
        [MYTRACELIGHT_TRACE_LIFECYCLE]: {
          type: 'string',
          value: 'stream',
        },
        [CULTURE_CALENDAR]: {
          type: 'string',
          value: expect.any(String),
        },
        [CULTURE_LOCALE]: {
          type: 'string',
          value: expect.any(String),
        },
        [CULTURE_TIMEZONE]: {
          type: 'string',
          value: expect.any(String),
        },
        [USER_AGENT_ORIGINAL]: {
          type: 'string',
          value: expect.any(String),
        },
        [URL_FULL]: {
          type: 'string',
          value: expect.any(String),
        },
        [URL_PATH]: {
          type: 'string',
          value: '/index.html',
        },
        [MYTRACELIGHT_IDLE_SPAN_FINISH_REASON]: {
          type: 'string',
          value: 'idleTimeout',
        },
        [MYTRACELIGHT_OP]: {
          type: 'string',
          value: 'ui.action.click',
        },
        [MYTRACELIGHT_ORIGIN]: {
          type: 'string',
          value: 'auto.browser.interactions',
        },
        [MYTRACELIGHT_SDK_NAME]: {
          type: 'string',
          value: 'mytracelight.javascript.browser',
        },
        [MYTRACELIGHT_SDK_VERSION]: {
          type: 'string',
          value: SDK_VERSION,
        },
        [MYTRACELIGHT_SDK_INTEGRATIONS]: {
          type: 'array',
          value: expect.arrayContaining(['BrowserTracing', 'SpanStreaming']),
        },
        [MYTRACELIGHT_SEGMENT_ID]: {
          type: 'string',
          value: interactionSegmentSpan!.span_id,
        },
        [MYTRACELIGHT_SEGMENT_NAME]: {
          type: 'string',
          value: 'Click',
        },
        [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: {
          type: 'string',
          value: 'custom',
        },
        [MYTRACELIGHT_ENVIRONMENT]: {
          type: 'string',
          value: 'production',
        },
      },
      end_timestamp: expect.any(Number),
      is_segment: true,
      name: 'Click',
      span_id: interactionSegmentSpan!.span_id,
      start_timestamp: expect.any(Number),
      status: 'ok',
      trace_id: pageloadSpan.trace_id, // same trace id as pageload
    });

    const loAFSpans = interactionSpanTree.filter(span => getSpanOp(span)?.startsWith('ui.long_animation_frame'));
    expect(loAFSpans).toHaveLength(browserName === 'chromium' ? 1 : 0);

    const interactionSpan = interactionSpanTree.find(span => getSpanOp(span) === 'ui.interaction.click');
    expect(interactionSpan).toEqual({
      attributes: {
        [MYTRACELIGHT_IS_LOCALHOST]: { value: false, type: 'boolean' },
        [MYTRACELIGHT_TRACE_LIFECYCLE]: {
          type: 'string',
          value: 'stream',
        },
        [MYTRACELIGHT_OP]: {
          type: 'string',
          value: 'ui.interaction.click',
        },
        [USER_AGENT_ORIGINAL]: {
          type: 'string',
          value: expect.any(String),
        },
        [MYTRACELIGHT_ORIGIN]: {
          type: 'string',
          value: 'auto.browser.interactions',
        },
        [MYTRACELIGHT_SDK_NAME]: {
          type: 'string',
          value: 'mytracelight.javascript.browser',
        },
        [MYTRACELIGHT_SDK_VERSION]: {
          type: 'string',
          value: SDK_VERSION,
        },
        [MYTRACELIGHT_SEGMENT_ID]: {
          type: 'string',
          value: interactionSegmentSpan!.span_id,
        },
        [MYTRACELIGHT_SEGMENT_NAME]: {
          type: 'string',
          value: 'Click',
        },
        [MYTRACELIGHT_ENVIRONMENT]: {
          type: 'string',
          value: 'production',
        },
        [BROWSER_WEB_VITAL_INP_TARGET]: {
          type: 'string',
          value: 'body > button.clicked',
        },
      },
      end_timestamp: expect.any(Number),
      is_segment: false,
      name: 'Click',
      parent_span_id: interactionSegmentSpan!.span_id,
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
      start_timestamp: expect.any(Number),
      status: 'ok',
      trace_id: pageloadSpan.trace_id, // same trace id as pageload
    });

    const interactionSpanDuration = (interactionSpan!.end_timestamp - interactionSpan!.start_timestamp) * 1000;
    expect(interactionSpanDuration).toBeGreaterThan(65);
    expect(interactionSpanDuration).toBeLessThan(200);
    expect(interactionSpan?.status).toBe('ok');
  },
);
