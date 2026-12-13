import 'reflect-metadata';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { MyTraceLightModule } from '../src/setup';

describe('MyTraceLightModule', () => {
  it('registers the tracing interceptor once when imported with forRoot()', () => {
    const staticProviders: unknown[] = Reflect.getMetadata('providers', MyTraceLightModule) ?? [];
    const dynamicProviders: unknown[] = MyTraceLightModule.forRoot().providers ?? [];

    const interceptors = [...staticProviders, ...dynamicProviders].filter(
      provider => (provider as { provide?: unknown }).provide === APP_INTERCEPTOR,
    );

    expect(interceptors).toHaveLength(1);
  });
});
