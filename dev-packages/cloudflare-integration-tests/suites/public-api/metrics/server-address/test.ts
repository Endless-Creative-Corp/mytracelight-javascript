import type { SerializedMetricContainer } from '@mytracelight/core';
import { expect, it } from 'vitest';
import { createRunner } from '../../../../runner';

it('should add server.address attribute to metrics when serverName is set', async ({ signal }) => {
  const runner = createRunner(__dirname)
    .expect(envelope => {
      const metric = envelope[1]?.[0]?.[1] as SerializedMetricContainer;

      expect(metric.items[0]).toEqual(
        expect.objectContaining({
          name: 'test.counter',
          type: 'counter',
          value: 1,
          timestamp: expect.any(Number),
          trace_id: expect.any(String),
          attributes: {
            endpoint: {
              type: 'string',
              value: '/api/test',
            },
            'mytracelight.environment': {
              type: 'string',
              value: 'test',
            },
            'mytracelight.release': {
              type: 'string',
              value: expect.any(String),
            },
            'mytracelight.sdk.name': {
              type: 'string',
              value: 'mytracelight.javascript.cloudflare',
            },
            'mytracelight.sdk.version': {
              type: 'string',
              value: expect.any(String),
            },
            'mytracelight.timestamp.sequence': {
              type: 'integer',
              value: expect.any(Number),
            },
            'server.address': {
              type: 'string',
              value: 'mi-servidor.com',
            },
          },
        }),
      );
    })
    .start(signal);
  await runner.makeRequest('get', '/');
  await runner.completed();
});
