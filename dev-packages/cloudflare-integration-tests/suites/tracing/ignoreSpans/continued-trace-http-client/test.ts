import { createTestServer } from '@mytracelight-internal/test-utils';
import { expect, it } from 'vitest';
import { createRunner } from '../../../../runner';
import { getSpanOp, getSpansFromEnvelope } from '../../../../spanUtils';

it('preserves a positive sampling decision when the outgoing fetch span is ignored', async ({ signal }) => {
  let outgoingMyTraceLightTrace: string | string[] | undefined;

  const [serverUrl, closeTestServer] = await createTestServer()
    .get('/outgoing', headers => {
      outgoingMyTraceLightTrace = headers['mytracelight-trace'];
      expect(headers['baggage']).toBe(
        'mytracelight-trace_id=12345678901234567890123456789012,mytracelight-sample_rate=1,mytracelight-sampled=true,mytracelight-public_key=public,mytracelight-sample_rand=0.5',
      );
    })
    .start();

  const runner = createRunner(__dirname)
    .withServerUrl(serverUrl)
    .expect(envelope => {
      const spans = getSpansFromEnvelope(envelope);
      const serverSpan = spans.find(span => getSpanOp(span) === 'http.server');

      expect(serverSpan?.is_segment).toBe(true);
      expect(serverSpan?.trace_id).toBe('12345678901234567890123456789012');
      expect(outgoingMyTraceLightTrace).toBe(`12345678901234567890123456789012-${serverSpan?.span_id}-1`);
      expect(spans.some(span => getSpanOp(span) === 'http.client')).toBe(false);
    })
    .start(signal);

  try {
    const response = await runner.makeRequest<{ status: string }>('get', '/', {
      headers: {
        'mytracelight-trace': '12345678901234567890123456789012-1234567890123456-1',
        baggage:
          'mytracelight-trace_id=12345678901234567890123456789012,mytracelight-sample_rate=1,mytracelight-sampled=true,mytracelight-public_key=public,mytracelight-sample_rand=0.5',
      },
    });

    expect(response?.status).toBe('ok');
    await runner.completed();
  } finally {
    closeTestServer();
  }
});
