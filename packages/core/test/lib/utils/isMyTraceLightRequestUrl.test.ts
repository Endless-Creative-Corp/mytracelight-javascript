import { describe, expect, it } from 'vitest';
import { isMyTraceLightRequestUrl } from '../../../src';
import type { Client } from '../../../src/client';

describe('isMyTraceLightRequestUrl', () => {
  it.each([
    ['http://mytracelight-dsn.com/my-url?mytracelight_key=123', 'mytracelight-dsn.com', ''],

    ['http://tunnel:4200', 'mytracelight-dsn.com', 'http://tunnel:4200'],
    ['http://tunnel:4200', 'mytracelight-dsn.com', 'http://tunnel:4200/'],
    ['http://tunnel:4200/', 'mytracelight-dsn.com', 'http://tunnel:4200'],
    ['http://tunnel:4200/', 'another-dsn.com', 'http://tunnel:4200'],
  ])('returns `true` for url=%s, dsn=%s, tunnel=%s', (url: string, dsn: string, tunnel: string) => {
    const client = {
      getOptions: () => ({ tunnel }),
      getDsn: () => ({ host: dsn }),
    } as unknown as Client;

    expect(isMyTraceLightRequestUrl(url, client)).toBe(true);
  });

  it.each([
    ['http://tunnel:4200/?mytracelight_key=123', 'another-dsn.com', ''],
    ['http://mytracelight-dsn.com/my-url', 'mytracelight-dsn.com', ''],
    ['http://mytracelight-dsn.com', 'mytracelight-dsn.com', ''],
    ['http://sAntry-dsn.com/?mytracelight_key=123', 'mytracelight-dsn.com', ''],
    ['http://sAntry-dsn.com/?sAntry_key=123', 'sAntry-dsn.com', ''],
    ['/ingest', 'mytracelight-dsn.com', ''],
    ['/ingest?mytracelight_key=123', 'mytracelight-dsn.com', ''],
    ['/ingest', '', ''],
    ['', '', ''],
    ['', 'mytracelight-dsn.com', ''],

    ['http://tunnel:4200/', 'another-dsn.com', 'http://tunnel:4200/mytracelight-tunnel'],
    ['http://tunnel:4200/a', 'mytracelight-dsn.com', 'http://tunnel:4200'],
    ['http://tunnel:4200/a', '', 'http://tunnel:4200/'],
  ])('returns `false` for url=%s, dsn=%s, tunnel=%s', (url: string, dsn: string, tunnel: string) => {
    const client = {
      getOptions: () => ({ tunnel }),
      getDsn: () => ({ host: dsn }),
    } as unknown as Client;

    expect(isMyTraceLightRequestUrl(url, client)).toBe(false);
  });

  it('handles undefined client', () => {
    expect(isMyTraceLightRequestUrl('http://mytracelight-dsn.com/my-url?mytracelight_key=123', undefined)).toBe(false);
  });

  it('does not treat attacker-controlled hostnames that merely contain the DSN host as MyTraceLight URLs', () => {
    const dsnHost = 'o123456.ingest.mytracelight.my.id';
    const client = {
      getOptions: () => ({ tunnel: '' }),
      getDsn: () => ({ host: dsnHost }),
    } as unknown as Client;

    expect(
      isMyTraceLightRequestUrl(`https://${dsnHost}.attacker.com/exfil?mytracelight_key=fake&data=stolen`, client),
    ).toBe(false);
  });

  it('still matches legitimate subdomains of the DSN host', () => {
    const dsnHost = 'ingest.mytracelight.my.id';
    const client = {
      getOptions: () => ({ tunnel: '' }),
      getDsn: () => ({ host: dsnHost }),
    } as unknown as Client;

    expect(
      isMyTraceLightRequestUrl('https://o123456.ingest.mytracelight.my.id/api/1/store/?mytracelight_key=abc', client),
    ).toBe(true);
  });
});
