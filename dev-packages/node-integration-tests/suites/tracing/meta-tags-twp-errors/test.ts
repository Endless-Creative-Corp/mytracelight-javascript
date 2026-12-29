import { afterAll, describe, expect, test } from 'vitest';
import { cleanupChildProcesses, createRunner } from '../../../utils/runner';

describe('errors in TwP mode have same trace in trace context and getTraceData()', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  // In a request handler, the spanId is consistent inside of the request
  test('in incoming request', async () => {
    const runner = createRunner(__dirname, 'server.js')
      .expect({
        event: event => {
          const { contexts } = event;
          const { trace_id, span_id } = contexts?.trace || {};
          expect(trace_id).toMatch(/^[a-f\d]{32}$/);
          expect(span_id).toMatch(/^[a-f\d]{16}$/);

          const traceData = contexts?.traceData || {};

          expect(traceData['mytracelight-trace']).toEqual(`${trace_id}-${span_id}`);

          expect(traceData.baggage).toContain(`mytracelight-trace_id=${trace_id}`);
          expect(traceData.baggage).not.toContain('mytracelight-sampled=');

          expect(traceData.metaTags).toContain(`<meta name="mytracelight-trace" content="${trace_id}-${span_id}"/>`);
          expect(traceData.metaTags).toContain(`mytracelight-trace_id=${trace_id}`);
          expect(traceData.metaTags).not.toContain('mytracelight-sampled=');
        },
      })
      .start();
    runner.makeRequest('get', '/test');
    await runner.completed();
  });

  // Outside of a request handler, the spanId is random
  test('outside of a request handler', async () => {
    await createRunner(__dirname, 'no-server.js')
      .expect({
        event: event => {
          const { contexts } = event;
          const { trace_id, span_id } = contexts?.trace || {};
          expect(trace_id).toMatch(/^[a-f\d]{32}$/);
          expect(span_id).toMatch(/^[a-f\d]{16}$/);

          const traceData = contexts?.traceData || {};

          expect(traceData['mytracelight-trace']).toMatch(/^[a-f\d]{32}-[a-f\d]{16}$/);
          expect(traceData['mytracelight-trace']).toContain(`${trace_id}-`);
          // span_id is a random span ID
          expect(traceData['mytracelight-trace']).not.toContain(span_id);

          expect(traceData.baggage).toContain(`mytracelight-trace_id=${trace_id}`);
          expect(traceData.baggage).not.toContain('mytracelight-sampled=');

          expect(traceData.metaTags).toMatch(/<meta name="mytracelight-trace" content="[a-f\d]{32}-[a-f\d]{16}"\/>/);
          expect(traceData.metaTags).toContain(`<meta name="mytracelight-trace" content="${trace_id}-`);
          // span_id is a random span ID
          expect(traceData.metaTags).not.toContain(span_id);
          expect(traceData.metaTags).toContain(`mytracelight-trace_id=${trace_id}`);
          expect(traceData.metaTags).not.toContain('mytracelight-sampled=');
        },
      })
      .start()
      .completed();
  });
});
