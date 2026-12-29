import {
  MYTRACELIGHT_IS_LOCALHOST,
  CULTURE_CALENDAR,
  CULTURE_LOCALE,
  CULTURE_TIMEZONE,
  URL_FULL,
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  MYTRACELIGHT_SEGMENT_ID,
  MYTRACELIGHT_SEGMENT_NAME,
  MYTRACELIGHT_SDK_NAME,
  MYTRACELIGHT_SDK_VERSION,
  MYTRACELIGHT_TRACE_LIFECYCLE,
  USER_AGENT_ORIGINAL,
  MYTRACELIGHT_ENVIRONMENT,
  MYTRACELIGHT_SDK_INTEGRATIONS,
  MYTRACELIGHT_STATUS_MESSAGE,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { SDK_VERSION, SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { waitForStreamedSpanEnvelope } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest('sends a streamed span envelope by default', async ({ getLocalTestUrl, page }) => {
  const spanEnvelopePromise = waitForStreamedSpanEnvelope(page);

  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);

  const spanEnvelope = await spanEnvelopePromise;

  const envelopeHeader = spanEnvelope[0];
  const envelopeItem = spanEnvelope[1];
  const spans = envelopeItem[0][1].items;

  expect(envelopeHeader).toEqual({
    sdk: {
      name: 'mytracelight.javascript.browser',
      version: SDK_VERSION,
    },
    sent_at: expect.any(String),
    trace: {
      environment: 'production',
      public_key: 'public',
      sample_rand: expect.any(String),
      sample_rate: '1',
      sampled: 'true',
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      transaction: 'test-span',
    },
  });

  const numericSampleRand = parseFloat(envelopeHeader.trace!.sample_rand!);
  const traceId = envelopeHeader.trace!.trace_id;

  expect(Number.isNaN(numericSampleRand)).toBe(false);

  expect(envelopeItem).toEqual([
    [
      { content_type: 'application/vnd.mytracelight.items.span.v2+json', item_count: 4, type: 'span' },
      {
        version: 2,
        ingest_settings: { infer_ip: 'auto', infer_user_agent: 'auto' },
        items: expect.any(Array),
      },
    ],
  ]);

  const segmentSpanId = spans.find(s => !!s.is_segment)?.span_id;
  expect(segmentSpanId).toBeDefined();

  expect(spans).toEqual([
    {
      attributes: {
        [MYTRACELIGHT_IS_LOCALHOST]: { value: false, type: 'boolean' },
        [MYTRACELIGHT_OP]: {
          type: 'string',
          value: 'test-child',
        },
        [MYTRACELIGHT_ORIGIN]: {
          type: 'string',
          value: 'manual',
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
          value: segmentSpanId,
        },
        [MYTRACELIGHT_SEGMENT_NAME]: {
          type: 'string',
          value: 'test-span',
        },
        [MYTRACELIGHT_ENVIRONMENT]: {
          type: 'string',
          value: 'production',
        },
        [MYTRACELIGHT_TRACE_LIFECYCLE]: {
          type: 'string',
          value: 'stream',
        },
        [USER_AGENT_ORIGINAL]: {
          type: 'string',
          value: expect.any(String),
        },
      },
      end_timestamp: expect.any(Number),
      is_segment: false,
      name: 'test-child-span',
      parent_span_id: segmentSpanId,
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
      start_timestamp: expect.any(Number),
      status: 'ok',
      trace_id: traceId,
    },
    {
      attributes: {
        [MYTRACELIGHT_IS_LOCALHOST]: { value: false, type: 'boolean' },
        [MYTRACELIGHT_ORIGIN]: {
          type: 'string',
          value: 'manual',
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
          value: segmentSpanId,
        },
        [MYTRACELIGHT_SEGMENT_NAME]: {
          type: 'string',
          value: 'test-span',
        },
        [MYTRACELIGHT_ENVIRONMENT]: {
          type: 'string',
          value: 'production',
        },
        [MYTRACELIGHT_TRACE_LIFECYCLE]: {
          type: 'string',
          value: 'stream',
        },
        [USER_AGENT_ORIGINAL]: {
          type: 'string',
          value: expect.any(String),
        },
      },
      end_timestamp: expect.any(Number),
      is_segment: false,
      name: 'test-inactive-span',
      parent_span_id: segmentSpanId,
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
      start_timestamp: expect.any(Number),
      status: 'ok',
      trace_id: traceId,
    },
    {
      attributes: {
        [MYTRACELIGHT_IS_LOCALHOST]: { value: false, type: 'boolean' },
        [MYTRACELIGHT_ORIGIN]: {
          type: 'string',
          value: 'manual',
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
          value: segmentSpanId,
        },
        [MYTRACELIGHT_SEGMENT_NAME]: {
          type: 'string',
          value: 'test-span',
        },
        [MYTRACELIGHT_ENVIRONMENT]: {
          type: 'string',
          value: 'production',
        },
        [MYTRACELIGHT_STATUS_MESSAGE]: {
          type: 'string',
          value: 'Connection Refused',
        },
        [MYTRACELIGHT_TRACE_LIFECYCLE]: {
          type: 'string',
          value: 'stream',
        },
        [USER_AGENT_ORIGINAL]: {
          type: 'string',
          value: expect.any(String),
        },
      },
      end_timestamp: expect.any(Number),
      is_segment: false,
      name: 'test-manual-span',
      parent_span_id: segmentSpanId,
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
      start_timestamp: expect.any(Number),
      status: 'error',
      trace_id: traceId,
    },
    {
      attributes: {
        [MYTRACELIGHT_IS_LOCALHOST]: { value: false, type: 'boolean' },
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
        [MYTRACELIGHT_OP]: {
          type: 'string',
          value: 'test',
        },
        [MYTRACELIGHT_ORIGIN]: {
          type: 'string',
          value: 'manual',
        },
        [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE]: {
          type: 'integer',
          value: 1,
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
          value: expect.arrayContaining(['SpanStreaming']),
        },
        [MYTRACELIGHT_SEGMENT_ID]: {
          type: 'string',
          value: segmentSpanId,
        },
        [MYTRACELIGHT_SEGMENT_NAME]: {
          type: 'string',
          value: 'test-span',
        },
        [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: {
          type: 'string',
          value: 'custom',
        },
        [MYTRACELIGHT_ENVIRONMENT]: {
          type: 'string',
          value: 'production',
        },
        [MYTRACELIGHT_TRACE_LIFECYCLE]: {
          type: 'string',
          value: 'stream',
        },
      },
      end_timestamp: expect.any(Number),
      is_segment: true,
      name: 'test-span',
      span_id: segmentSpanId,
      start_timestamp: expect.any(Number),
      status: 'ok',
      trace_id: traceId,
    },
  ]);
});
