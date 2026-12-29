import { describe, expect, it } from 'vitest';
import { createTraceHandOff, extractTraceHandOff } from '../../../src/common/utils/traceHandOff';

const TRACE_ID = '12312012123120121231201212312012';
const SPAN_ID = '1121201211212012';
const MYTRACELIGHT_TRACE = `${TRACE_ID}-${SPAN_ID}-1`;
const BAGGAGE = `mytracelight-trace_id=${TRACE_ID},mytracelight-public_key=public,mytracelight-sample_rate=1,mytracelight-sampled=true,mytracelight-transaction=GET%20%2Fa%2Cb%3Dc`;
// A trace of a browser with Replay, longer than a single entry.
const LONG_BAGGAGE = [
  `mytracelight-trace_id=${TRACE_ID}`,
  `mytracelight-public_key=${'a'.repeat(32)}`,
  'mytracelight-org_id=447951',
  'mytracelight-environment=production',
  `mytracelight-release=${'f'.repeat(40)}`,
  'mytracelight-sample_rate=1',
  'mytracelight-sampled=true',
  'mytracelight-sample_rand=0.8723648172364817',
  'mytracelight-transaction=%2Fblog%2F%5Bslug%5D',
  `mytracelight-replay_id=${'b'.repeat(32)}`,
].join(',');

function getEntries(tracestate: string): Array<[string, string]> {
  return tracestate.split(',').map(member => {
    const [key, value] = member.split(/=(.*)/s);
    return [key!, value!];
  });
}

describe('createTraceHandOff', () => {
  it('creates a traceparent and a tracestate that carries the span ID and the dynamic sampling context', () => {
    expect(createTraceHandOff(MYTRACELIGHT_TRACE, BAGGAGE)).toEqual({
      traceparent: `00-${TRACE_ID}-${SPAN_ID}-01`,
      tracestate: `mytracelight-nextjs=chunks:1;span_id:${SPAN_ID};public_key:public;sample_rate:1;sampled:true;transaction:GET%20%2Fa%2Cb%3Dc`,
    });
  });

  it('marks an unsampled trace', () => {
    expect(createTraceHandOff(`${TRACE_ID}-${SPAN_ID}-0`, undefined)).toEqual({
      traceparent: `00-${TRACE_ID}-${SPAN_ID}-00`,
      tracestate: `mytracelight-nextjs=chunks:1;span_id:${SPAN_ID}`,
    });
  });

  it('splits a long dynamic sampling context into entries of at most 128 characters, key included', () => {
    const entries = getEntries(createTraceHandOff(MYTRACELIGHT_TRACE, LONG_BAGGAGE)!.tracestate);

    expect(entries.map(([key]) => key)).toEqual([
      'mytracelight-nextjs',
      'mytracelight-nextjs-1',
      'mytracelight-nextjs-2',
    ]);
    for (const [key, value] of entries) {
      expect(`${key}=${value}`.length).toBeLessThanOrEqual(128);
      expect(value).toMatch(/^[\x21-\x2b\x2d-\x3c\x3e-\x7e]+$/);
    }
    expect(entries[0]![1]).toMatch(new RegExp(`^chunks:3;span_id:${SPAN_ID};`));
  });

  it('leaves the dynamic sampling context out when it would need more than 9 entries', () => {
    const baggage = `${BAGGAGE},mytracelight-release=${'r'.repeat(1200)}`;
    expect(createTraceHandOff(MYTRACELIGHT_TRACE, baggage)?.tracestate).toBe(
      `mytracelight-nextjs=chunks:1;span_id:${SPAN_ID}`,
    );
  });

  it('creates nothing without a mytracelight-trace', () => {
    expect(createTraceHandOff(undefined, BAGGAGE)).toBeUndefined();
  });
});

describe('extractTraceHandOff', () => {
  it('restores the mytracelight-trace and the baggage of a hand-off', () => {
    const { traceparent, tracestate } = createTraceHandOff(MYTRACELIGHT_TRACE, BAGGAGE)!;
    expect(extractTraceHandOff(traceparent, `vendor=value,${tracestate}`)).toEqual({
      'mytracelight-trace': MYTRACELIGHT_TRACE,
      baggage: BAGGAGE,
    });
  });

  it('restores the whole dynamic sampling context of a hand-off split into several entries', () => {
    const { traceparent, tracestate } = createTraceHandOff(MYTRACELIGHT_TRACE, LONG_BAGGAGE)!;
    const reversed = tracestate.split(',').reverse().join(',');
    expect(extractTraceHandOff(traceparent, `vendor=value,${reversed}`)).toEqual({
      'mytracelight-trace': MYTRACELIGHT_TRACE,
      baggage: LONG_BAGGAGE,
    });
  });

  it('restores only the mytracelight-trace when an entry of the hand-off is missing', () => {
    const { traceparent, tracestate } = createTraceHandOff(MYTRACELIGHT_TRACE, LONG_BAGGAGE)!;
    const withoutLastEntry = tracestate.split(',').slice(0, -1).join(',');
    expect(extractTraceHandOff(traceparent, withoutLastEntry)).toEqual({ 'mytracelight-trace': MYTRACELIGHT_TRACE });
  });

  it('restores only the mytracelight-trace of a hand-off without a dynamic sampling context', () => {
    const { traceparent, tracestate } = createTraceHandOff(MYTRACELIGHT_TRACE, undefined)!;
    expect(extractTraceHandOff(traceparent, tracestate)).toEqual({ 'mytracelight-trace': MYTRACELIGHT_TRACE });
  });

  it('continues the hand-off next to the mytracelight-trace the proxy received', () => {
    const { traceparent, tracestate } = createTraceHandOff(MYTRACELIGHT_TRACE, BAGGAGE, '3333333333333333')!;
    expect(tracestate).toMatch(
      new RegExp(`^mytracelight-nextjs=chunks:\\d;span_id:${SPAN_ID};parent:3333333333333333;`),
    );
    expect(extractTraceHandOff(traceparent, tracestate, `${TRACE_ID}-3333333333333333-1`)).toEqual({
      'mytracelight-trace': MYTRACELIGHT_TRACE,
      baggage: BAGGAGE,
    });
  });

  it('ignores the hand-off next to a newer mytracelight-trace', () => {
    const { traceparent, tracestate } = createTraceHandOff(MYTRACELIGHT_TRACE, BAGGAGE, '3333333333333333')!;
    expect(extractTraceHandOff(traceparent, tracestate, `${TRACE_ID}-4444444444444444-1`)).toBeUndefined();

    const withoutParent = createTraceHandOff(MYTRACELIGHT_TRACE, BAGGAGE)!;
    expect(
      extractTraceHandOff(withoutParent.traceparent, withoutParent.tracestate, `${TRACE_ID}-4444444444444444-1`),
    ).toBeUndefined();
  });

  it('ignores a traceparent without the tracestate entry of a hand-off', () => {
    expect(extractTraceHandOff(`00-${TRACE_ID}-${SPAN_ID}-01`, 'vendor=value')).toBeUndefined();
    expect(extractTraceHandOff(`00-${TRACE_ID}-${SPAN_ID}-01`, undefined)).toBeUndefined();
  });

  it('ignores a traceparent of another span than the one of the hand-off', () => {
    const { tracestate } = createTraceHandOff(MYTRACELIGHT_TRACE, BAGGAGE)!;
    expect(extractTraceHandOff(`00-${TRACE_ID}-2222222222222222-01`, tracestate)).toBeUndefined();
  });

  it('ignores a malformed tracestate entry', () => {
    expect(
      extractTraceHandOff(`00-${TRACE_ID}-${SPAN_ID}-01`, `mytracelight-nextjs=chunks:1;span_id:${SPAN_ID};a:%E0%A4%A`),
    ).toBe(undefined);
  });
});
