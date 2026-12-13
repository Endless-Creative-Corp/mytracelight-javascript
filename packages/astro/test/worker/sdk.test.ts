import { CloudflareClient, SDK_VERSION } from '@mytracelight/cloudflare';
import { getMainCarrier } from '@mytracelight/core';
import { afterEach, describe, expect, it } from 'vitest';
import { init, setBindingsGetter } from '../../src/worker/sdk';

describe('MyTraceLight worker SDK', () => {
  afterEach(() => {
    getMainCarrier().__MYTRACELIGHT__ = undefined;
    setBindingsGetter(undefined);
  });

  it('initializes a Cloudflare client with Astro metadata', () => {
    const client = init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337', cacheClient: false });

    expect(client).toBeInstanceOf(CloudflareClient);
    expect(client?.getOptions()._metadata?.sdk).toEqual({
      name: 'mytracelight.javascript.astro',
      version: SDK_VERSION,
      packages: [
        { name: 'npm:@mytracelight/astro', version: SDK_VERSION },
        { name: 'npm:@mytracelight/cloudflare', version: SDK_VERSION },
      ],
    });
  });

  it('fills options the user left unset from the bindings', () => {
    setBindingsGetter(() => ({
      MYTRACELIGHT_DSN: 'https://binding@dsn.ingest.mytracelight.my.id/1',
      MYTRACELIGHT_ENVIRONMENT: 'from-binding',
    }));

    const client = init({ environment: 'from-options', cacheClient: false });

    expect(client?.getOptions()).toMatchObject({
      dsn: 'https://binding@dsn.ingest.mytracelight.my.id/1',
      environment: 'from-options',
    });
  });

  it('keeps the DSN the user passed over the binding', () => {
    setBindingsGetter(() => ({ MYTRACELIGHT_DSN: 'https://binding@dsn.ingest.mytracelight.my.id/1' }));

    const client = init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337', cacheClient: false });

    expect(client?.getOptions().dsn).toBe('https://public@dsn.ingest.mytracelight.my.id/1337');
  });
});
