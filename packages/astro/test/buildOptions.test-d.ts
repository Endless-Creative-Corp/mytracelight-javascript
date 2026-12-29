import { describe, expectTypeOf, it } from 'vitest';
import type { MyTraceLightOptions } from '../src/integration/types';

describe('MyTraceLight Astro build-time options type', () => {
  it('includes all options based on type BuildTimeOptionsBase', () => {
    const completeOptions: MyTraceLightOptions = {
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
      },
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

      // --- MyTraceLightOptions specific options ---
      enabled: true,
      clientInitPath: './src/mytracelight.client.config.ts',
      serverInitPath: './src/mytracelight.server.config.ts',
      autoInstrumentation: {
        requestHandler: true,
      },
    };

    expectTypeOf(completeOptions).toEqualTypeOf<MyTraceLightOptions>();
  });

  it('allows partial configuration', () => {
    const minimalOptions: MyTraceLightOptions = { enabled: true };

    expectTypeOf(minimalOptions).toEqualTypeOf<MyTraceLightOptions>();

    const partialOptions: MyTraceLightOptions = {
      enabled: true,
      debug: false,
      org: 'my-org',
      project: 'my-project',
    };

    expectTypeOf(partialOptions).toEqualTypeOf<MyTraceLightOptions>();
  });

  it('supports BuildTimeOptionsBase options at top level', () => {
    const baseOptions: MyTraceLightOptions = {
      // Test that all BuildTimeOptionsBase options are available at top level
      org: 'test-org',
      project: 'test-project',
      authToken: 'test-token',
      mytracelightUrl: 'https://custom.mytracelight.my.id',
      headers: { 'Custom-Header': 'value' },
      telemetry: false,
      silent: true,
      debug: true,
      sourcemaps: {
        disable: false,
        assets: ['./dist/**/*.js'],
        ignore: ['./dist/test/**/*'],
        filesToDeleteAfterUpload: ['./dist/**/*.map'],
      },
      release: {
        name: '1.0.0',
        create: true,
        finalize: false,
      },
      bundleSizeOptimizations: {
        excludeDebugStatements: true,
        excludeTracing: true,
      },
    };

    expectTypeOf(baseOptions).toEqualTypeOf<MyTraceLightOptions>();
  });

  it('rejects the removed `unstable_mytracelightVitePluginOptions`', () => {
    const options: MyTraceLightOptions = {
      // @ts-expect-error - not an option, use the top-level build options instead
      unstable_mytracelightVitePluginOptions: {
        sourcemaps: { assets: './dist/**/*' },
      },
    };

    expectTypeOf(options).toEqualTypeOf<MyTraceLightOptions>();
  });

  it('rejects the removed `sourceMapsUploadOptions`', () => {
    const options: MyTraceLightOptions = {
      // @ts-expect-error - not an option, use the top-level build options instead
      sourceMapsUploadOptions: {
        org: 'my-org',
        project: 'my-project',
      },
    };

    expectTypeOf(options).toEqualTypeOf<MyTraceLightOptions>();
  });
});
