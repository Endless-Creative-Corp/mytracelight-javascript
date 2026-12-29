import { expect } from '@playwright/test';
import type { MetricEnvelope } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import {
  getFirstMyTraceLightEnvelopeRequest,
  properFullEnvelopeRequestParser,
  shouldSkipMetricsTest,
  shouldSkipTracingTest,
} from '../../../../utils/helpers';

// Only run this for npm package exports and CDN bundles with metrics and tracing
// (the test uses MyTraceLight.startSpan which requires tracing)
mytracelightTest.skip(shouldSkipTracingTest() || shouldSkipMetricsTest());

mytracelightTest('should capture all metric types', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const event = await getFirstMyTraceLightEnvelopeRequest<MetricEnvelope>(page, url, properFullEnvelopeRequestParser);
  const envelopeItems = event[1];

  expect(envelopeItems[0]).toEqual([
    {
      type: 'trace_metric',
      item_count: 6,
      content_type: 'application/vnd.mytracelight.items.trace-metric+json',
    },
    {
      version: 2,
      ingest_settings: { infer_ip: 'auto', infer_user_agent: 'auto' },
      items: [
        {
          timestamp: expect.any(Number),
          trace_id: expect.any(String),
          name: 'test.counter',
          type: 'counter',
          value: 1,
          attributes: {
            endpoint: { value: '/api/test', type: 'string' },
            'mytracelight.release': { value: '1.0.0', type: 'string' },
            'mytracelight.environment': { value: 'test', type: 'string' },
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          trace_id: expect.any(String),
          name: 'test.gauge',
          type: 'gauge',
          unit: 'millisecond',
          value: 42,
          attributes: {
            server: { value: 'test-1', type: 'string' },
            'mytracelight.release': { value: '1.0.0', type: 'string' },
            'mytracelight.environment': { value: 'test', type: 'string' },
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          trace_id: expect.any(String),
          name: 'test.distribution',
          type: 'distribution',
          unit: 'second',
          value: 200,
          attributes: {
            priority: { value: 'high', type: 'string' },
            'mytracelight.release': { value: '1.0.0', type: 'string' },
            'mytracelight.environment': { value: 'test', type: 'string' },
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          trace_id: expect.any(String),
          span_id: expect.any(String),
          name: 'test.span.counter',
          type: 'counter',
          value: 1,
          attributes: {
            operation: { value: 'test', type: 'string' },
            'mytracelight.release': { value: '1.0.0', type: 'string' },
            'mytracelight.environment': { value: 'test', type: 'string' },
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          trace_id: expect.any(String),
          name: 'test.user.counter',
          type: 'counter',
          value: 1,
          attributes: {
            action: { value: 'click', type: 'string' },
            'user.id': { value: 'user-123', type: 'string' },
            'user.email': { value: 'test@example.com', type: 'string' },
            'user.name': { value: 'testuser', type: 'string' },
            'mytracelight.release': { value: '1.0.0', type: 'string' },
            'mytracelight.environment': { value: 'test', type: 'string' },
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          trace_id: expect.stringMatching(/^[\da-f]{32}$/),
          name: 'test.scope.attributes.counter',
          type: 'counter',
          value: 1,
          attributes: {
            action: {
              type: 'string',
              value: 'click',
            },
            scope_attribute_1: {
              type: 'integer',
              value: 1,
            },
            scope_attribute_2: {
              type: 'string',
              value: 'test',
            },
            scope_attribute_3: {
              type: 'integer',
              unit: 'gigabyte',
              value: 38,
            },
            'mytracelight.environment': {
              type: 'string',
              value: 'test',
            },
            'mytracelight.release': {
              type: 'string',
              value: '1.0.0',
            },
            'mytracelight.sdk.name': {
              type: 'string',
              value: 'mytracelight.javascript.browser',
            },
            'mytracelight.sdk.version': {
              type: 'string',
              value: expect.any(String),
            },
            'mytracelight.timestamp.sequence': {
              type: 'integer',
              value: expect.any(Number),
            },
            'user.email': {
              type: 'string',
              value: 'test@example.com',
            },
            'user.id': {
              type: 'string',
              value: 'user-123',
            },
            'user.name': {
              type: 'string',
              value: 'testuser',
            },
          },
        },
      ],
    },
  ]);
});
