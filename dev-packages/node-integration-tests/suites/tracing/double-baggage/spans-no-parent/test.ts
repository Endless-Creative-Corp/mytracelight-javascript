import { MYTRACELIGHT_OP, URL_FULL } from '@mytracelight/conventions/attributes';
import { HTTP_CLIENT } from '@mytracelight/conventions/op';
import { createTestServer } from '@mytracelight-internal/test-utils';
import { describe, expect } from 'vitest';
import { createEsmAndCjsTests } from '../../../../utils/runner';
import { expectConsistentTraceId, expectNoDuplicateMyTraceLightBaggageKeys, expectUserSetTraceId } from '../expects';

describe('double baggage prevention', () => {
  createEsmAndCjsTests(__dirname, 'scenario.mjs', 'instrument.mjs', (createRunner, test) => {
    test('fetch with manual getTraceData() does not duplicate mytracelight baggage entries', async () => {
      const [SERVER_URL, closeTestServer] = await createTestServer()
        .get('/api/fetch-custom-headers', headers => {
          // fetch with manual getTraceData() headers
          expect(headers['mytracelight-trace']).not.toContain(',');
          expectNoDuplicateMyTraceLightBaggageKeys(headers['baggage']);
          expectConsistentTraceId(headers);
          expectUserSetTraceId(headers);
        })
        .get('/api/fetch', headers => {
          // fetch without manual headers (baseline)
          expect(headers['mytracelight-trace']).toEqual(expect.stringMatching(/^[a-f\d]{32}-[a-f\d]{16}(-[01])?$/));
          expectNoDuplicateMyTraceLightBaggageKeys(headers['baggage']);
          expectConsistentTraceId(headers);
        })
        .get('/api/http-custom-headers', headers => {
          // http.request with manual getTraceData() headers
          expect(headers['mytracelight-trace']).not.toContain(',');
          expectNoDuplicateMyTraceLightBaggageKeys(headers['baggage']);
          expectConsistentTraceId(headers);
          expectUserSetTraceId(headers);
        })
        .start();

      await createRunner()
        .withEnv({ SERVER_URL })
        .unordered()
        .expect({
          event: {
            exception: {
              values: [{ type: 'Error', value: 'done' }],
            },
          },
        })
        .expect({
          span: container => {
            const spans = container.items;
            expect(spans.map(span => span.attributes[URL_FULL]?.value).sort()).toEqual([
              `${SERVER_URL}/api/fetch`,
              `${SERVER_URL}/api/fetch-custom-headers`,
            ]);
            for (const span of spans) {
              expect(span.attributes[MYTRACELIGHT_OP]?.value).toBe(HTTP_CLIENT);
              expect(span.is_segment).toBe(true);
              expect(span.parent_span_id).toBeUndefined();
            }
          },
        })
        .start()
        .completed();
      closeTestServer();
    });
  });
});
