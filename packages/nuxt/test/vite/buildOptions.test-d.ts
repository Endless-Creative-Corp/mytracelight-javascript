import { describe, expectTypeOf, it } from 'vitest';
import type { MyTraceLightNuxtModuleOptions } from '../../src/common/types';

describe('MyTraceLight Nuxt build-time options type', () => {
  it('includes all options based on type BuildTimeOptionsBase', () => {
    const completeOptions: MyTraceLightNuxtModuleOptions = {
      // --- BuildTimeOptionsBase options ---
      org: 'test-org',
      project: ['test-project', 'other-project'],
      authToken: 'test-auth-token',
      mytracelightUrl: 'https://mytracelight.my.id',
      headers: { Authorization: ' Bearer test-auth-token' },
      telemetry: true,
      silent: false,
      // eslint-disable-next-line no-console
      errorHandler: (err: Error) => console.warn(err),
      debug: false,
      sourcemaps: {
        disable: false,
        assets: ['./dist/**/*'],
        ignore: ['./dist/*.map'],
        filesToDeleteAfterUpload: ['./dist/*.map'],
        rewriteSources: (source: string) => source,
        resolveSourceMap: (artifactPath: string) => `${artifactPath}.map`,
      },
      moduleMetadata: { team: 'sdk' },
      release: {
        name: 'test-release-1.0.0',
        create: true,
        finalize: true,
        dist: 'test-dist',
        vcsRemote: 'origin',
        setCommits: {
          auto: false,
          repo: 'test/repo',
          commit: 'abc123',
          previousCommit: 'def456',
          ignoreMissing: false,
          ignoreEmpty: false,
        },
        deploy: {
          env: 'production',
          started: 1234567890,
          finished: 1234567900,
          time: 10,
          name: 'deployment-name',
          url: 'https://example.com',
        },
      },
      bundleSizeOptimizations: {
        excludeDebugStatements: true,
        excludeTracing: false,
        excludeReplayShadowDom: true,
        excludeReplayIframe: true,
        excludeReplayWorker: true,
      },
      buildTimeInstrumentation: false,

      // --- MyTraceLightNuxtModuleOptions specific options ---
      enabled: true,
      autoInjectServerMyTraceLight: 'experimental_dynamic-import',
      configDir: '~/custom-config',
      experimental_entrypointWrappedFunctions: ['default', 'handler', 'server', 'customExport'],
    };

    expectTypeOf(completeOptions).toEqualTypeOf<MyTraceLightNuxtModuleOptions>();
  });

  it('rejects the removed `unstable_mytracelightBundlerPluginOptions`', () => {
    const options: MyTraceLightNuxtModuleOptions = {
      // @ts-expect-error - not an option, use the top-level build options instead
      unstable_mytracelightBundlerPluginOptions: {
        sourcemaps: { assets: './dist/**/*' },
      },
    };

    expectTypeOf(options).toEqualTypeOf<MyTraceLightNuxtModuleOptions>();
  });

  it('allows partial configuration', () => {
    const minimalOptions: MyTraceLightNuxtModuleOptions = { enabled: true };

    expectTypeOf(minimalOptions).toEqualTypeOf<MyTraceLightNuxtModuleOptions>();

    const partialOptions: MyTraceLightNuxtModuleOptions = {
      enabled: true,
      debug: false,
    };

    expectTypeOf(partialOptions).toEqualTypeOf<MyTraceLightNuxtModuleOptions>();
  });
});
