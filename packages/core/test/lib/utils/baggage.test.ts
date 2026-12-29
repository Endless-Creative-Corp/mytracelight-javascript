import { describe, expect, test, it, vi } from 'vitest';
import {
  baggageHeaderToDynamicSamplingContext,
  dynamicSamplingContextToMyTraceLightBaggageHeader,
  mergeBaggageHeaders,
  parseBaggageHeader,
  objectToBaggageHeader,
} from '../../../src/utils/baggage';

const DEBUG_WARNS: string[] = [];

vi.mock(import('../../../src/debug-build'), () => ({ DEBUG_BUILD: true }));
vi.mock('../../../src/utils/debug-logger', () => ({
  debug: {
    warn(msg: string) {
      DEBUG_WARNS.push(msg);
    },
  },
}));

test.each([
  ['', undefined],
  ['     ', undefined],
  ['mytracelight-environment=production,mytracelight-release=10.0.2', { environment: 'production', release: '10.0.2' }],
  [
    'userId=alice,serverNode=DF%2028,isProduction=false,mytracelight-environment=production,mytracelight-release=10.0.2',
    { environment: 'production', release: '10.0.2' },
  ],
  ['userId=alice,serverNode=DF%2028,isProduction=false', undefined],
  [
    'userId=alice,    serverNode=DF%2028   , isProduction=false,   ,,mytracelight-environment=production,,mytracelight-release=10.0.2',
    { environment: 'production', release: '10.0.2' },
  ],
  [['userId=alice', 'mytracelight-environment=production', 'foo=bar'], { environment: 'production' }],
  [
    ['userId=alice,   userName=bob', 'mytracelight-environment=production,mytracelight-release=1.0.1', 'foo=bar'],
    { environment: 'production', release: '1.0.1' },
  ],
  [
    ['', 'mytracelight-environment=production,mytracelight-release=1.0.1', '    ', 'foo=bar'],
    { environment: 'production', release: '1.0.1' },
  ],
  [42, undefined],
])('baggageHeaderToDynamicSamplingContext(%j) should return %j', (input, expectedOutput) => {
  expect(baggageHeaderToDynamicSamplingContext(input)).toStrictEqual(expectedOutput);
});

test.each([
  [undefined, undefined],
  [{}, undefined],
  [{ release: 'abcdf' }, 'mytracelight-release=abcdf'],
  [{ release: 'abcdf', environment: '1234' }, 'mytracelight-release=abcdf,mytracelight-environment=1234'],
  [
    { release: 'abcdf', environment: '1234', someRandomKey: 'foo' },
    'mytracelight-release=abcdf,mytracelight-environment=1234,mytracelight-someRandomKey=foo',
  ],
])('dynamicSamplingContextToMyTraceLightBaggageHeader(%j) should return %j', (input, expectedOutput) => {
  expect(dynamicSamplingContextToMyTraceLightBaggageHeader(input)).toStrictEqual(expectedOutput);
});

describe('parseBaggageHeader', () => {
  test.each([
    [undefined, undefined],
    [1, undefined],
    [true, undefined],
    [false, undefined],
    [null, undefined],
    [NaN, undefined],
    [Infinity, undefined],
    [0, undefined],
    ['', undefined],
    ['foo', {}],
    [
      'mytracelight-environment=production,mytracelight-release=10.0.2,foo=bar',
      { 'mytracelight-environment': 'production', 'mytracelight-release': '10.0.2', foo: 'bar' },
    ],
    [
      ['mytracelight-environment=production,mytracelight-release=10.0.2,foo=bar', 'foo2=bar2'],
      { 'mytracelight-environment': 'production', 'mytracelight-release': '10.0.2', foo: 'bar', foo2: 'bar2' },
    ],
    // ignores malformed baggage entries
    ['foo=bar,foo2=%3G', { foo: 'bar' }],
  ])('parseBaggageHeader(%j) should return %j', (input, expectedOutput) => {
    const actual = parseBaggageHeader(input);
    expect(actual).toStrictEqual(expectedOutput);
  });

  test('should preserve property values with equal signs', () => {
    // see https://www.w3.org/TR/baggage/#example
    const baggageHeader = 'key1=value1;property1;property2, key2 = value2, key3=value3; propertyKey=propertyValue';
    const result = parseBaggageHeader(baggageHeader);

    expect(result).toStrictEqual({
      key1: 'value1;property1;property2',
      key2: 'value2',
      key3: 'value3; propertyKey=propertyValue',
    });
  });
});

describe('objectToBaggageHeader', () => {
  it('does not create a baggage header that is too big', () => {
    const obj: Record<string, string> = {};
    // it takes this many to exceed the limit
    for (let i = 0; i < 765; i++) {
      obj[`foo${i}`] = String(i);
    }
    const header = objectToBaggageHeader(obj);
    expect(header?.endsWith(',foo764=764')).toBe(false);
    expect(Number(header?.length) < 8192).toBe(true);
    expect(DEBUG_WARNS).toStrictEqual([
      'Not adding key: foo764 with val: 764 to baggage header due to exceeding baggage size limits.',
    ]);
  });
});

describe('mergeBaggageHeaders', () => {
  it('returns new baggage when existing is undefined', () => {
    const result = mergeBaggageHeaders(undefined, 'foo=bar');
    expect(result).toBe('foo=bar');
  });

  it('returns existing baggage when new baggage is empty', () => {
    const result = mergeBaggageHeaders('foo=bar', '');
    expect(result).toBe('foo=bar');
  });

  it('returns existing baggage when new baggage is invalid', () => {
    const result = mergeBaggageHeaders('foo=bar', 'invalid');
    expect(result).toBe('foo=bar');
  });

  it('handles empty existing baggage', () => {
    const result = mergeBaggageHeaders('', 'foo=bar,mytracelight-release=1.0.0');
    expect(result).toBe('foo=bar,mytracelight-release=1.0.0');
  });

  it('preserves existing non-MyTraceLight entries', () => {
    const result = mergeBaggageHeaders('foo=bar,other=vendor', 'foo=newvalue,third=party');

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('third=party');
    expect(entries).not.toContain('foo=newvalue');
  });

  it('overwrites existing MyTraceLight entries with new ones', () => {
    const result = mergeBaggageHeaders(
      'mytracelight-release=1.0.0,mytracelight-environment=prod',
      'mytracelight-release=2.0.0,mytracelight-environment=staging',
    );

    const entries = result?.split(',');
    expect(entries).toContain('mytracelight-release=2.0.0');
    expect(entries).toContain('mytracelight-environment=staging');
    expect(entries).not.toContain('mytracelight-release=1.0.0');
    expect(entries).not.toContain('mytracelight-environment=prod');
  });

  it('merges MyTraceLight and non-MyTraceLight entries correctly', () => {
    const result = mergeBaggageHeaders(
      'foo=bar,mytracelight-release=1.0.0,other=vendor',
      'mytracelight-release=2.0.0,third=party',
    );

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('third=party');
    expect(entries).toContain('mytracelight-release=2.0.0');
    expect(entries).not.toContain('mytracelight-release=1.0.0');
  });

  it('handles third-party baggage with MyTraceLight entries', () => {
    const result = mergeBaggageHeaders(
      'other=vendor,foo=bar,third=party,mytracelight-release=9.9.9,mytracelight-environment=staging,mytracelight-sample_rate=0.54,last=item',
      'mytracelight-release=2.1.0,mytracelight-environment=myEnv',
    );

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('last=item');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('third=party');
    expect(entries).toContain('mytracelight-environment=myEnv');
    expect(entries).toContain('mytracelight-release=2.1.0');
    expect(entries).not.toContain('mytracelight-environment=staging');
    expect(entries).not.toContain('mytracelight-release=9.9.9');
  });

  it('adds new MyTraceLight entries when they do not exist', () => {
    const result = mergeBaggageHeaders(
      'foo=bar,other=vendor',
      'mytracelight-release=1.0.0,mytracelight-environment=prod',
    );

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('mytracelight-release=1.0.0');
    expect(entries).toContain('mytracelight-environment=prod');
  });

  it('handles array-type existing baggage', () => {
    const result = mergeBaggageHeaders(['foo=bar', 'other=vendor'], 'mytracelight-release=1.0.0');

    const entries = (result as string)?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('mytracelight-release=1.0.0');
  });

  it('preserves order of existing entries', () => {
    const result = mergeBaggageHeaders('first=1,second=2,third=3', 'fourth=4');
    expect(result).toBe('first=1,second=2,third=3,fourth=4');
  });

  it('handles complex scenario with multiple MyTraceLight keys', () => {
    const result = mergeBaggageHeaders(
      'foo=bar,mytracelight-release=old,mytracelight-environment=old,other=vendor',
      'mytracelight-release=new,mytracelight-environment=new,mytracelight-transaction=test,new=entry',
    );

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('mytracelight-release=new');
    expect(entries).toContain('mytracelight-environment=new');
    expect(entries).toContain('mytracelight-transaction=test');
    expect(entries).toContain('new=entry');
    expect(entries).not.toContain('mytracelight-release=old');
    expect(entries).not.toContain('mytracelight-environment=old');
  });

  it('overwrites existing MyTraceLight entries with new SDK values', () => {
    const result = mergeBaggageHeaders(
      'mytracelight-trace_id=abc123,mytracelight-sampled=false,non-mytracelight=keep',
      'mytracelight-trace_id=xyz789,mytracelight-sampled=true',
    );

    const entries = result?.split(',');
    expect(entries).toContain('mytracelight-trace_id=xyz789');
    expect(entries).toContain('mytracelight-sampled=true');
    expect(entries).toContain('non-mytracelight=keep');
    expect(entries).not.toContain('mytracelight-trace_id=abc123');
    expect(entries).not.toContain('mytracelight-sampled=false');
  });

  it('merges non-conflicting baggage entries', () => {
    const existing = 'custom-key=value';
    const newBaggage = 'mytracelight-environment=production';
    const result = mergeBaggageHeaders(existing, newBaggage);
    expect(result).toBe('custom-key=value,mytracelight-environment=production');
  });

  it('overwrites existing MyTraceLight entries when keys conflict', () => {
    const existing = 'mytracelight-environment=staging';
    const newBaggage = 'mytracelight-environment=production';
    const result = mergeBaggageHeaders(existing, newBaggage);
    expect(result).toBe('mytracelight-environment=production');
  });

  it('handles multiple entries with MyTraceLight conflicts', () => {
    const existing = 'custom-key=value1,mytracelight-environment=staging';
    const newBaggage = 'mytracelight-environment=production,mytracelight-trace_id=123';
    const result = mergeBaggageHeaders(existing, newBaggage);
    expect(result).toContain('custom-key=value1');
    expect(result).toContain('mytracelight-environment=production');
    expect(result).toContain('mytracelight-trace_id=123');
    expect(result).not.toContain('mytracelight-environment=staging');
  });

  it('removes all mytracelight- values from old baggage and only adds new ones (if at least one new mytracelight- value is present)', () => {
    const existing = 'mytracelight-trace_id=old,mytracelight-sampled=false,non-mytracelight=keep';
    const newBaggage = 'mytracelight-trace_id=new,mytracelight-environment=new';
    const result = mergeBaggageHeaders(existing, newBaggage);
    expect(result).toBe('non-mytracelight=keep,mytracelight-trace_id=new,mytracelight-environment=new');
  });

  it('preserves existing mytracelight entries when new baggage has no mytracelight entries', () => {
    const result = mergeBaggageHeaders('mytracelight-release=1.0.0,foo=bar', 'baz=qux');

    expect(result).toBe('mytracelight-release=1.0.0,foo=bar,baz=qux');
  });
});
