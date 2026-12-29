import { afterAll, describe, expect, test } from 'vitest';
import { cleanupChildProcesses, createRunner } from '../../../utils/runner';
import { EXPECTED_SDK_NAME } from '../../../utils';

describe('logger public API', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  test('captures logs with custom scopes and parameters in different forms', async () => {
    const runner = createRunner(__dirname, 'subject.ts')
      .expect({
        log: logsContainer => {
          expect(logsContainer).toEqual({
            version: 2,
            items: [
              {
                attributes: {
                  foo: {
                    type: 'string',
                    value: 'bar1',
                  },
                  'mytracelight.release': {
                    type: 'string',
                    value: '1.0',
                  },
                  'mytracelight.sdk.name': {
                    type: 'string',
                    value: EXPECTED_SDK_NAME,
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
                    value: expect.any(String),
                  },
                  'user.name': {
                    type: 'string',
                    value: 'h4cktor',
                  },
                },
                body: 'test info',
                level: 'info',
                severity_number: 9,
                timestamp: expect.any(Number),
                trace_id: expect.stringMatching(/^[\da-f]{32}$/),
              },
              {
                attributes: {
                  foo: {
                    type: 'string',
                    value: 'bar2',
                  },
                  'mytracelight.message.parameter.0': {
                    type: 'integer',
                    value: 1,
                  },
                  'mytracelight.message.template': {
                    type: 'string',
                    value: 'test info with %d',
                  },
                  'mytracelight.release': {
                    type: 'string',
                    value: '1.0',
                  },
                  'mytracelight.sdk.name': {
                    type: 'string',
                    value: EXPECTED_SDK_NAME,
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
                    value: expect.any(String),
                  },
                  'user.name': {
                    type: 'string',
                    value: 'h4cktor',
                  },
                },
                body: 'test info with 1',
                level: 'info',
                severity_number: 9,
                timestamp: expect.any(Number),
                trace_id: expect.stringMatching(/^[\da-f]{32}$/),
              },
              {
                attributes: {
                  foo: {
                    type: 'string',
                    value: 'bar3',
                  },
                  'mytracelight.message.parameter.0': {
                    type: 'integer',
                    value: 1,
                  },
                  'mytracelight.message.template': {
                    type: 'string',
                    value: 'test info with fmt %s',
                  },
                  'mytracelight.release': {
                    type: 'string',
                    value: '1.0',
                  },
                  'mytracelight.sdk.name': {
                    type: 'string',
                    value: EXPECTED_SDK_NAME,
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
                    value: expect.any(String),
                  },
                  'user.name': {
                    type: 'string',
                    value: 'h4cktor',
                  },
                },
                body: 'test info with fmt 1',
                level: 'info',
                severity_number: 9,
                timestamp: expect.any(Number),
                trace_id: expect.stringMatching(/^[\da-f]{32}$/),
              },
            ],
          });
        },
      })
      .start();

    await runner.completed();
  });
});
