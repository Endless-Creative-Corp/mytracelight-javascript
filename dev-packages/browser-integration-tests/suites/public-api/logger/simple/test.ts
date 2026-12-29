import { expect } from '@playwright/test';
import type { LogEnvelope } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import {
  getFirstMyTraceLightEnvelopeRequest,
  properFullEnvelopeRequestParser,
  shouldSkipLogsTest,
} from '../../../../utils/helpers';

// Only run this for npm package exports and CDN bundles with logs
mytracelightTest.skip(shouldSkipLogsTest());

mytracelightTest('should capture all logging methods', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const event = await getFirstMyTraceLightEnvelopeRequest<LogEnvelope>(page, url, properFullEnvelopeRequestParser);
  const envelopeItems = event[1];

  expect(envelopeItems[0]).toEqual([
    {
      type: 'log',
      item_count: 12,
      content_type: 'application/vnd.mytracelight.items.log+json',
    },
    {
      version: 2,
      ingest_settings: { infer_ip: 'auto', infer_user_agent: 'auto' },
      items: [
        {
          timestamp: expect.any(Number),
          level: 'trace',
          body: 'test trace',
          severity_number: 1,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'debug',
          body: 'test debug',
          severity_number: 5,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'info',
          body: 'test info',
          severity_number: 9,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'warn',
          body: 'test warn',
          severity_number: 13,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'error',
          body: 'test error',
          severity_number: 17,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'fatal',
          body: 'test fatal',
          severity_number: 21,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'trace',
          body: 'test trace stringArg false 123',
          severity_number: 1,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
            'mytracelight.message.template': { value: 'test %s %s %s %s', type: 'string' },
            'mytracelight.message.parameter.0': { value: 'trace', type: 'string' },
            'mytracelight.message.parameter.1': { value: 'stringArg', type: 'string' },
            'mytracelight.message.parameter.2': { value: false, type: 'boolean' },
            'mytracelight.message.parameter.3': { value: 123, type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'debug',
          body: 'test debug stringArg false 123',
          severity_number: 5,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
            'mytracelight.message.template': { value: 'test %s %s %s %s', type: 'string' },
            'mytracelight.message.parameter.0': { value: 'debug', type: 'string' },
            'mytracelight.message.parameter.1': { value: 'stringArg', type: 'string' },
            'mytracelight.message.parameter.2': { value: false, type: 'boolean' },
            'mytracelight.message.parameter.3': { value: 123, type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'info',
          body: 'test info stringArg false 123',
          severity_number: 9,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
            'mytracelight.message.template': { value: 'test %s %s %s %s', type: 'string' },
            'mytracelight.message.parameter.0': { value: 'info', type: 'string' },
            'mytracelight.message.parameter.1': { value: 'stringArg', type: 'string' },
            'mytracelight.message.parameter.2': { value: false, type: 'boolean' },
            'mytracelight.message.parameter.3': { value: 123, type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'warn',
          body: 'test warn stringArg false 123',
          severity_number: 13,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
            'mytracelight.message.template': { value: 'test %s %s %s %s', type: 'string' },
            'mytracelight.message.parameter.0': { value: 'warn', type: 'string' },
            'mytracelight.message.parameter.1': { value: 'stringArg', type: 'string' },
            'mytracelight.message.parameter.2': { value: false, type: 'boolean' },
            'mytracelight.message.parameter.3': { value: 123, type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'error',
          body: 'test error stringArg false 123',
          severity_number: 17,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
            'mytracelight.message.template': { value: 'test %s %s %s %s', type: 'string' },
            'mytracelight.message.parameter.0': { value: 'error', type: 'string' },
            'mytracelight.message.parameter.1': { value: 'stringArg', type: 'string' },
            'mytracelight.message.parameter.2': { value: false, type: 'boolean' },
            'mytracelight.message.parameter.3': { value: 123, type: 'integer' },
          },
        },
        {
          timestamp: expect.any(Number),
          level: 'fatal',
          body: 'test fatal stringArg false 123',
          severity_number: 21,
          trace_id: expect.any(String),
          attributes: {
            'mytracelight.sdk.name': { value: 'mytracelight.javascript.browser', type: 'string' },
            'mytracelight.sdk.version': { value: expect.any(String), type: 'string' },
            'mytracelight.timestamp.sequence': { value: expect.any(Number), type: 'integer' },
            'mytracelight.message.template': { value: 'test %s %s %s %s', type: 'string' },
            'mytracelight.message.parameter.0': { value: 'fatal', type: 'string' },
            'mytracelight.message.parameter.1': { value: 'stringArg', type: 'string' },
            'mytracelight.message.parameter.2': { value: false, type: 'boolean' },
            'mytracelight.message.parameter.3': { value: 123, type: 'integer' },
          },
        },
      ],
    },
  ]);
});
