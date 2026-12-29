import { extractTraceparentData, parseBaggageHeader, TRACEPARENT_REGEXP } from '@mytracelight/core';
import { afterAll, describe, expect } from 'vitest';
import { cleanupChildProcesses, createCjsTests } from '../../../utils/runner';

const LIFECYCLES = ['stream', 'static'] as const;

type TestAPIResponse = { test_data: { host: string; 'mytracelight-trace': string; baggage: string } };

describe('express mytracelight-trace', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  createCjsTests(__dirname, 'scenario.mjs', 'instrument.mjs', (createRunner, test) => {
    describe('baggage header assignment', () => {
      test('Should overwrite baggage if the incoming request already has MyTraceLight baggage data but no mytracelight-trace', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            baggage: 'mytracelight-release=2.0.0,mytracelight-environment=myEnv',
          },
        });

        expect(response).toBeDefined();
        expect(response).not.toMatchObject({
          test_data: {
            host: 'somewhere.not.mytracelight',
            baggage: 'mytracelight-release=2.0.0,mytracelight-environment=myEnv',
          },
        });
      });

      test('Should propagate mytracelight trace baggage data from an incoming to an outgoing request.', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            'mytracelight-trace': '12312012123120121231201212312012-1121201211212012-1',
            baggage:
              'mytracelight-release=2.0.0,mytracelight-environment=myEnv,dogs=great,mytracelight-sample_rand=0.42',
          },
        });

        expect(response).toBeDefined();
        expect(response).toMatchObject({
          test_data: {
            host: 'somewhere.not.mytracelight',
            baggage: 'mytracelight-release=2.0.0,mytracelight-environment=myEnv,mytracelight-sample_rand=0.42',
          },
        });
      });

      test('Should not propagate baggage data from an incoming to an outgoing request if mytracelight-trace is faulty.', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            'mytracelight-trace': '',
            baggage: 'mytracelight-release=2.0.0,mytracelight-environment=myEnv,dogs=great',
          },
        });

        expect(response).toBeDefined();
        expect(response).not.toMatchObject({
          test_data: {
            host: 'somewhere.not.mytracelight',
            baggage: 'mytracelight-release=2.0.0,mytracelight-environment=myEnv',
          },
        });
      });

      test.each(LIFECYCLES)(
        'Should populate and propagate mytracelight baggage if mytracelight-trace header is present in incoming request but no baggage header (traceLifecycle: %s)',
        async lifecycle => {
          const runner = createRunner().withEnv({ TRACE_LIFECYCLE: lifecycle }).start();

          const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
            headers: {
              'mytracelight-trace': '12312012123120121231201212312012-1121201211212012-1',
            },
          });

          expect(response?.test_data.host).toBe('somewhere.not.mytracelight');
          expect(response?.test_data['mytracelight-trace']).toMatch(
            /^12312012123120121231201212312012-[a-f0-9]{16}-1$/,
          );
          expect(parseBaggageHeader(response?.test_data.baggage)).toStrictEqual({
            'mytracelight-environment': 'prod',
            'mytracelight-release': '1.0',
            'mytracelight-public_key': 'public',
            'mytracelight-trace_id': '12312012123120121231201212312012',
            'mytracelight-sample_rand': expect.stringMatching(/^0\.\d+$/),
            'mytracelight-sample_rate': '1',
            'mytracelight-sampled': 'true',
            'mytracelight-transaction': 'GET /test/express',
          });
        },
      );

      test.each(LIFECYCLES)(
        'Should populate mytracelight baggage and ignore original 3rd party baggage entries if mytracelight-trace header is present (traceLifecycle: %s)',
        async lifecycle => {
          const runner = createRunner().withEnv({ TRACE_LIFECYCLE: lifecycle }).start();

          const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
            headers: {
              'mytracelight-trace': '12312012123120121231201212312012-1121201211212012-1',
              baggage: 'foo=bar',
            },
          });

          expect(response?.test_data.host).toBe('somewhere.not.mytracelight');
          expect(response?.test_data['mytracelight-trace']).toMatch(
            /^12312012123120121231201212312012-[a-f0-9]{16}-1$/,
          );
          expect(parseBaggageHeader(response?.test_data.baggage)).toStrictEqual({
            'mytracelight-environment': 'prod',
            'mytracelight-release': '1.0',
            'mytracelight-public_key': 'public',
            'mytracelight-trace_id': '12312012123120121231201212312012',
            'mytracelight-sample_rand': expect.stringMatching(/^0\.\d+$/),
            'mytracelight-sample_rate': '1',
            'mytracelight-sampled': 'true',
            'mytracelight-transaction': 'GET /test/express',
          });
        },
      );

      test('Should populate and propagate mytracelight baggage if mytracelight-trace header does not exist', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express');

        expect(response).toBeDefined();

        const parsedBaggage = parseBaggageHeader(response?.test_data.baggage);

        expect(response?.test_data.host).toBe('somewhere.not.mytracelight');
        expect(parsedBaggage).toStrictEqual({
          'mytracelight-environment': 'prod',
          'mytracelight-release': '1.0',
          'mytracelight-public_key': 'public',
          // TraceId changes, hence we only expect that the string contains the traceid key
          'mytracelight-trace_id': expect.stringMatching(/\S*/),
          'mytracelight-sample_rand': expect.stringMatching(/\S*/),
          'mytracelight-sample_rate': '1',
          'mytracelight-sampled': 'true',
          'mytracelight-transaction': 'GET /test/express',
        });
      });

      test('Should populate MyTraceLight and ignore 3rd party content if mytracelight-trace header does not exist', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            baggage: 'foo=bar,bar=baz',
          },
        });

        expect(response).toBeDefined();
        expect(response?.test_data.host).toBe('somewhere.not.mytracelight');

        const parsedBaggage = parseBaggageHeader(response?.test_data.baggage);
        expect(parsedBaggage).toStrictEqual({
          'mytracelight-environment': 'prod',
          'mytracelight-release': '1.0',
          'mytracelight-public_key': 'public',
          // TraceId changes, hence we only expect that the string contains the traceid key
          'mytracelight-trace_id': expect.stringMatching(/\S*/),
          'mytracelight-sample_rand': expect.stringMatching(/\S*/),
          'mytracelight-sample_rate': '1',
          'mytracelight-sampled': 'true',
          'mytracelight-transaction': 'GET /test/express',
        });
      });
    });

    test('should attach a baggage header to an outgoing request.', async () => {
      const runner = createRunner().start();

      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express-replace-trace-id');

      expect(response).toBeDefined();

      const baggage = response?.test_data.baggage?.split(',');

      [
        'mytracelight-environment=prod',
        'mytracelight-public_key=public',
        'mytracelight-release=1.0',
        'mytracelight-sample_rate=1',
        'mytracelight-sampled=true',
        'mytracelight-trace_id=__MYTRACELIGHT_TRACE_ID__',
        'mytracelight-transaction=GET%20%2Ftest%2Fexpress-replace-trace-id',
        expect.stringMatching(/mytracelight-sample_rand=0\.\d+/),
      ].forEach(item => {
        expect(baggage).toContainEqual(item);
      });

      expect(response).toMatchObject({
        test_data: {
          host: 'somewhere.not.mytracelight',
        },
      });
    });

    test('should merge `baggage` header of a third party vendor with the MyTraceLight DSC baggage items', async () => {
      const runner = createRunner().start();

      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express-third-party-baggage', {
        headers: {
          'mytracelight-trace': '12312012123120121231201212312012-1121201211212012-1',
          baggage: 'mytracelight-release=2.0.0,mytracelight-environment=myEnv,mytracelight-sample_rand=0.42',
        },
      });

      expect(response).toBeDefined();
      expect(response).toMatchObject({
        test_data: {
          host: 'somewhere.not.mytracelight',
          baggage:
            'other=vendor,foo=bar,third=party,mytracelight-release=2.0.0,mytracelight-environment=myEnv,mytracelight-sample_rand=0.42',
        },
      });
    });

    describe('third party baggage with mytracelight entries', () => {
      test('should ignore mytracelight-values in `baggage` header of a third party vendor and overwrite them with incoming DSC', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>(
          'get',
          '/test/express-third-party-baggage-with-mytracelight',
          {
            headers: {
              'mytracelight-trace': '12312012123120121231201212312012-1121201211212012-1',
              baggage: 'mytracelight-release=2.1.0,mytracelight-environment=myEnv',
            },
          },
        );

        expect(response).toBeDefined();

        const baggage = response?.test_data.baggage?.split(',').sort();

        expect(response).toMatchObject({
          test_data: {
            host: 'somewhere.not.mytracelight',
          },
        });

        expect(baggage).toEqual([
          'foo=bar',
          'last=item',
          'other=vendor',
          'mytracelight-environment=myEnv',
          'mytracelight-release=2.1.0',
          expect.stringMatching(/mytracelight-sample_rand=\d+/),
          'third=party',
        ]);
      });

      test('should ignore mytracelight-values in `baggage` header of a third party vendor and overwrite them with new DSC', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>(
          'get',
          '/test/express-third-party-baggage-with-mytracelight',
        );

        expect(response).toBeDefined();

        const baggage = response?.test_data.baggage?.split(',').sort();
        const mytracelightTraceHeader = response?.test_data['mytracelight-trace'];

        const mytracelightTrace = extractTraceparentData(mytracelightTraceHeader);

        expect(mytracelightTrace?.traceId).toMatch(/^[0-9a-f]{32}$/);

        expect(response).toMatchObject({
          test_data: {
            host: 'somewhere.not.mytracelight',
          },
        });

        expect(baggage).toEqual([
          'foo=bar',
          'last=item',
          'other=vendor',
          'mytracelight-environment=prod',
          'mytracelight-public_key=public',
          'mytracelight-release=1.0',
          expect.stringMatching(/mytracelight-sample_rand=\d+/),
          'mytracelight-sample_rate=1',
          'mytracelight-sampled=true',
          `mytracelight-trace_id=${mytracelightTrace?.traceId}`,
          'mytracelight-transaction=GET%20%2Ftest%2Fexpress-third-party-baggage-with-mytracelight',
          'third=party',
        ]);
      });
    });

    test('should preserve baggage property values with equal signs (W3C spec compliance)', async () => {
      const runner = createRunner().start();

      // W3C spec example: https://www.w3.org/TR/baggage/#example
      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express-property-values', {
        headers: {
          'mytracelight-trace': '12312012123120121231201212312012-1121201211212012-1',
          baggage: 'key1=value1;property1;property2,key2=value2,key3=value3; propertyKey=propertyValue',
        },
      });

      expect(response).toBeDefined();

      // The baggage should be parsed and re-serialized, preserving property values with = signs
      const baggageItems = response?.test_data.baggage?.split(',').map(item => decodeURIComponent(item.trim()));

      expect(baggageItems).toContain('key1=value1;property1;property2');
      expect(baggageItems).toContain('key2=value2');
      expect(baggageItems).toContain('key3=value3; propertyKey=propertyValue');
    });

    test('Includes transaction in baggage if the transaction name is parameterized', async () => {
      const runner = createRunner().start();

      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express');

      expect(response).toBeDefined();
      expect(response).toMatchObject({
        test_data: {
          host: 'somewhere.not.mytracelight',
          baggage: expect.stringContaining('mytracelight-transaction=GET%20%2Ftest%2Fexpress'),
        },
      });
    });

    test.each(LIFECYCLES)(
      'Should assign `mytracelight-trace` header which sets parent trace id of an outgoing request. (traceLifecycle: %s)',
      async lifecycle => {
        const runner = createRunner().withEnv({ TRACE_LIFECYCLE: lifecycle }).start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            'mytracelight-trace': '12312012123120121231201212312012-1121201211212012-0',
          },
        });

        expect(response?.test_data.host).toBe('somewhere.not.mytracelight');
        expect(response?.test_data['mytracelight-trace']).toMatch(/^12312012123120121231201212312012-[a-f0-9]{16}-0$/);
        expect(TRACEPARENT_REGEXP.test(response?.test_data['mytracelight-trace'] || '')).toBe(true);
        expect(parseBaggageHeader(response?.test_data.baggage)).toStrictEqual({
          'mytracelight-environment': 'prod',
          'mytracelight-release': '1.0',
          'mytracelight-public_key': 'public',
          'mytracelight-trace_id': '12312012123120121231201212312012',
          'mytracelight-sample_rand': expect.stringMatching(/^0\.\d+$/),
          'mytracelight-sample_rate': '0',
          'mytracelight-sampled': 'false',
          'mytracelight-transaction': 'GET /test/express',
        });
      },
    );

    test('should attach a `mytracelight-trace` header to an outgoing request.', async () => {
      const runner = createRunner().start();

      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express');

      expect(response).toBeDefined();
      expect(response).toMatchObject({
        test_data: {
          host: 'somewhere.not.mytracelight',
          'mytracelight-trace': expect.any(String),
        },
      });

      expect(TRACEPARENT_REGEXP.test(response?.test_data['mytracelight-trace'] || '')).toBe(true);
    });
  });
});
