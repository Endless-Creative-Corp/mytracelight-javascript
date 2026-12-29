import { createTestServer } from '@mytracelight-internal/test-utils';
import { expect, test } from 'vitest';
import { createRunner } from '../../../utils/runner';
import { supports } from '../../../utils';

// Bun before 1.4 does not instrument outgoing `node:http` requests.
test.runIf(supports({ bunMin: '1.4.0' }))(
  'HttpIntegration should instrument correct requests when tracePropagationTargets option is provided',
  async () => {
    expect.assertions(11);

    const [SERVER_URL, closeTestServer] = await createTestServer()
      .get('/api/v0', headers => {
        expect(headers['baggage']).toEqual(expect.any(String));
        expect(headers['mytracelight-trace']).toEqual(expect.stringMatching(/^([a-f\d]{32})-([a-f\d]{16})-1$/));
        expect(headers['mytracelight-trace']).not.toEqual('00000000000000000000000000000000-0000000000000000-1');
      })
      .get('/api/v1', headers => {
        expect(headers['baggage']).toEqual(expect.any(String));
        expect(headers['mytracelight-trace']).toEqual(expect.stringMatching(/^([a-f\d]{32})-([a-f\d]{16})-1$/));
        expect(headers['mytracelight-trace']).not.toEqual('00000000000000000000000000000000-0000000000000000-1');
      })
      .get('/api/v2', headers => {
        expect(headers['baggage']).toBeUndefined();
        expect(headers['mytracelight-trace']).toBeUndefined();
      })
      .get('/api/v3', headers => {
        expect(headers['baggage']).toBeUndefined();
        expect(headers['mytracelight-trace']).toBeUndefined();
      })
      .start();

    await createRunner(__dirname, 'scenario.ts')
      .withEnv({ SERVER_URL })
      .expect({
        span: {
          // Span contents are tested elsewhere.
        },
      })
      .start()
      .completed();
    closeTestServer();
  },
);
