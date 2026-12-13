import { getMainCarrier } from '@mytracelight/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setBindingsGetter } from '../src/worker/sdk';

describe('workerd entry point', () => {
  afterEach(() => {
    getMainCarrier().__MYTRACELIGHT__ = undefined;
    setBindingsGetter(undefined);
    vi.resetModules();
    vi.doUnmock('cloudflare:workers');
  });

  it('inits with the bindings from `cloudflare:workers`', async () => {
    vi.doMock('cloudflare:workers', () => ({ env: { MYTRACELIGHT_DSN: 'https://binding@dsn.ingest.mytracelight.my.id/1' } }));

    const { init } = await import('../src/index.workerd');

    expect(init({ cacheClient: false })?.getOptions().dsn).toBe('https://binding@dsn.ingest.mytracelight.my.id/1');
  });

  it('inits without bindings when `env` is missing', async () => {
    vi.doMock('cloudflare:workers', () => ({ env: undefined }));

    const { init } = await import('../src/index.workerd');

    expect(init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337', cacheClient: false })?.getOptions().dsn).toBe(
      'https://public@dsn.ingest.mytracelight.my.id/1337',
    );
  });
});
