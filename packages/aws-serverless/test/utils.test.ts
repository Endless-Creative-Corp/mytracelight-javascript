import { describe, expect, test } from 'vitest';
import { getAwsTraceData } from '../src/utils';

const mockContext = {
  clientContext: {
    custom: {
      'mytracelight-trace': '12345678901234567890123456789012-1234567890123456-1',
      baggage: 'mytracelight-environment=production',
    },
  },
};
const mockEvent = {
  headers: {
    'mytracelight-trace': '12345678901234567890123456789012-1234567890123456-2',
    baggage: 'mytracelight-environment=staging',
  },
};

describe('getTraceData', () => {
  test('gets mytracelight trace data from the context', () => {
    // @ts-expect-error, a partial context object is fine here
    const traceData = getAwsTraceData({}, mockContext);

    expect(traceData['mytracelight-trace']).toEqual('12345678901234567890123456789012-1234567890123456-1');
    expect(traceData.baggage).toEqual('mytracelight-environment=production');
  });

  test('gets mytracelight trace data from the context even if event has data', () => {
    // @ts-expect-error, a partial context object is fine here
    const traceData = getAwsTraceData(mockEvent, mockContext);

    expect(traceData['mytracelight-trace']).toEqual('12345678901234567890123456789012-1234567890123456-1');
    expect(traceData.baggage).toEqual('mytracelight-environment=production');
  });

  test('gets mytracelight trace data from the event if no context is passed', () => {
    const traceData = getAwsTraceData(mockEvent);

    expect(traceData['mytracelight-trace']).toEqual('12345678901234567890123456789012-1234567890123456-2');
    expect(traceData.baggage).toEqual('mytracelight-environment=staging');
  });

  test('gets mytracelight trace data from the event if the context mytracelight trace is undefined', () => {
    const traceData = getAwsTraceData(mockEvent, {
      // @ts-expect-error, a partial context object is fine here
      clientContext: { custom: { 'mytracelight-trace': undefined, baggage: '' } },
    });

    expect(traceData['mytracelight-trace']).toEqual('12345678901234567890123456789012-1234567890123456-2');
    expect(traceData.baggage).toEqual('mytracelight-environment=staging');
  });
});
