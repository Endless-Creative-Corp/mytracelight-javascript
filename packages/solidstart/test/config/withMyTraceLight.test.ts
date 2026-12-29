import type { Nitro } from 'nitropack';
import type { Plugin } from 'vite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { withMyTraceLight } from '../../src/config';

const userDefinedNitroRollupBeforeHookMock = vi.fn();
const userDefinedNitroCloseHookMock = vi.fn();
const addInstrumentationFileToBuildMock = vi.fn();
const addMyTraceLightTopImportMock = vi.fn();

vi.mock('../../src/config/addInstrumentation', () => ({
  addInstrumentationFileToBuild: (...args: unknown[]) => addInstrumentationFileToBuildMock(...args),
  addMyTraceLightTopImport: (...args: unknown[]) => addMyTraceLightTopImportMock(...args),
}));

// Mirror the real plugin's contract: `buildTimeInstrumentation: false` yields the inert variant.
const orchestrionRollupMock = vi.fn((options?: { buildTimeInstrumentation?: boolean }) => ({
  name:
    options?.buildTimeInstrumentation === false
      ? 'mytracelight-orchestrion-disabled'
      : 'mytracelight-orchestrion-plugin',
}));
const commonJSInteropOptionsMock = {
  requireReturnsDefault: vi.fn(),
  ignoreTryCatch: vi.fn(),
};
vi.mock('@mytracelight/server-utils/orchestrion/rollup', () => ({
  mytracelightOrchestrionPlugin: (options?: { buildTimeInstrumentation?: boolean }) => orchestrionRollupMock(options),
  mytracelightCommonJSInteropPlugin: () => ({ name: 'mytracelight-commonjs-interop' }),
  commonJSInteropOptions: () => commonJSInteropOptionsMock,
}));
// Without a configured name, the real function falls back to the git SHA of this repository.
vi.mock('@mytracelight/bundler-plugins/core', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  resolveReleaseName: (name?: string) => name,
}));

vi.mock('@mytracelight/server-utils/orchestrion/config', () => ({
  INSTRUMENTED_MODULE_NAMES: ['mysql', 'ioredis'],
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('withMyTraceLight()', () => {
  const solidStartConfig = {
    middleware: './src/middleware.ts',
    server: {
      hooks: {
        close: userDefinedNitroCloseHookMock,
        'rollup:before': userDefinedNitroRollupBeforeHookMock,
      },
    },
  };
  const nitroOptions: Nitro = {
    options: {
      buildDir: '/path/to/buildDir',
      output: {
        serverDir: '/path/to/serverDir',
      },
      preset: 'vercel',
    },
  };
  const rollupConfig = { plugins: [] };

  function callMyTraceLightNitroModule(config: ReturnType<typeof withMyTraceLight>): {
    hookFn: (...args: unknown[]) => unknown;
  } {
    const modules = (config?.server as { modules?: unknown[] })?.modules || [];
    const mytracelightModule = modules[modules.length - 1] as (nitro: Nitro) => void;
    let hookFn: (...args: unknown[]) => unknown = () => {};
    const fakeNitro = {
      ...nitroOptions,
      hooks: {
        hook: (_name: string, fn: (...args: unknown[]) => unknown) => {
          hookFn = fn;
        },
      },
    } as unknown as Nitro;
    mytracelightModule(fakeNitro);
    return { hookFn };
  }

  it('registers a nitro module that hooks into rollup:before to add the instrumentation file', async () => {
    const config = withMyTraceLight(solidStartConfig, {});
    const { hookFn } = callMyTraceLightNitroModule(config);
    await hookFn(nitroOptions, rollupConfig);
    expect(addInstrumentationFileToBuildMock).toHaveBeenCalledWith(nitroOptions);
  });

  it('registers the managed tunnel plugin through server.plugins and keeps user plugins', () => {
    const config = withMyTraceLight({ server: { plugins: ['./user-plugin.ts'] } }, {});

    expect((config?.server as { plugins?: string[] }).plugins).toEqual([
      './user-plugin.ts',
      // Vitest serves the source file, the built package the transpiled one.
      expect.stringMatching(/\/nitro\/tunnelPlugin\.[jt]s$/),
    ]);
  });

  it('adds the release to the pages through a Nitro plugin that reads it from the server bundle', async () => {
    const config = withMyTraceLight({}, { release: { name: 'my-release' } });
    const { hookFn } = callMyTraceLightNitroModule(config);
    const plugins: Array<{ name: string; banner?: string }> = [];
    await hookFn(nitroOptions, { plugins });

    expect((config?.server as { plugins?: string[] }).plugins).toContainEqual(
      expect.stringMatching(/\/nitro\/releasePlugin\.[jt]s$/),
    );
    expect(plugins).toContainEqual({
      name: 'mytracelight-solidstart-release',
      banner: 'globalThis.__mytracelight_solidstart_release = "my-release";',
    });
  });

  it('does not add the release to the pages when `release.inject` is false', async () => {
    const config = withMyTraceLight({}, { release: { name: 'my-release', inject: false } });
    const { hookFn } = callMyTraceLightNitroModule(config);
    const plugins: Array<{ name: string }> = [];
    await hookFn(nitroOptions, { plugins });

    expect((config?.server as { plugins?: string[] }).plugins).not.toContainEqual(
      expect.stringMatching(/releasePlugin/),
    );
    expect(plugins.map(plugin => plugin.name)).not.toContain('mytracelight-solidstart-release');
  });

  it('does not override user-defined hooks in server.hooks', () => {
    const config = withMyTraceLight(solidStartConfig, {});
    expect(config?.server.hooks?.['rollup:before']).toBe(userDefinedNitroRollupBeforeHookMock);
    expect(config?.server.hooks?.close).toBe(userDefinedNitroCloseHookMock);
  });

  it('adds the instrumentation file as top level import when configured as top-level-import', async () => {
    const config = withMyTraceLight(solidStartConfig, { autoInjectServerMyTraceLight: 'top-level-import' });
    const { hookFn } = callMyTraceLightNitroModule(config);
    await hookFn(nitroOptions, rollupConfig);
    expect(addMyTraceLightTopImportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        options: {
          buildDir: '/path/to/buildDir',
          output: {
            serverDir: '/path/to/serverDir',
          },
          preset: 'vercel',
        },
      }),
    );
  });

  it('does not add the instrumentation file as top level import if autoInjectServerMyTraceLight is undefined', async () => {
    const config = withMyTraceLight(solidStartConfig, { autoInjectServerMyTraceLight: undefined });
    const { hookFn } = callMyTraceLightNitroModule(config);
    await hookFn(nitroOptions, rollupConfig);
    expect(addMyTraceLightTopImportMock).not.toHaveBeenCalled();
  });

  it('adds the mytracelight solidstart vite plugin', () => {
    const config = withMyTraceLight(solidStartConfig, {
      project: 'project',
      org: 'org',
      authToken: 'token',
    });
    const names = config?.vite.plugins.flat().map((plugin: Plugin) => plugin.name);
    expect(names).toEqual([
      'mytracelight-solidstart-tunnel-base-path',
      'mytracelight-solidstart-build-instrumentation-file',
      'mytracelight-solidstart-update-source-map-setting',
      'mytracelight-vite-plugin',
      'mytracelight-vite-module-versions',
      'mytracelight-vite-upload-staging',
    ]);
  });

  it('extends the passed in vite config object', () => {
    const config = withMyTraceLight(
      {
        ...solidStartConfig,
        vite: {
          plugins: [{ name: 'my-test-plugin' }],
        },
      },
      {
        project: 'project',
        org: 'org',
        authToken: 'token',
      },
    );

    const names = config?.vite.plugins.flat().map((plugin: Plugin) => plugin.name);
    expect(names).toEqual([
      'mytracelight-solidstart-tunnel-base-path',
      'mytracelight-solidstart-build-instrumentation-file',
      'mytracelight-solidstart-update-source-map-setting',
      'mytracelight-vite-plugin',
      'mytracelight-vite-module-versions',
      'mytracelight-vite-upload-staging',
      'my-test-plugin',
    ]);
  });

  it('extends the passed in vite function config', () => {
    const config = withMyTraceLight(
      {
        ...solidStartConfig,
        vite() {
          return { plugins: [{ name: 'my-test-plugin' }] };
        },
      },
      {
        project: 'project',
        org: 'org',
        authToken: 'token',
      },
    );

    const names = config
      ?.vite()
      .plugins.flat()
      .map((plugin: Plugin) => plugin.name);
    expect(names).toEqual([
      'mytracelight-solidstart-tunnel-base-path',
      'mytracelight-solidstart-build-instrumentation-file',
      'mytracelight-solidstart-update-source-map-setting',
      'mytracelight-vite-plugin',
      'mytracelight-vite-module-versions',
      'mytracelight-vite-upload-staging',
      'my-test-plugin',
    ]);
  });

  it('preserves existing server modules', () => {
    const existingModule = vi.fn();
    const config = withMyTraceLight(
      {
        ...solidStartConfig,
        server: {
          ...solidStartConfig.server,
          modules: [existingModule],
        },
      },
      {},
    );
    const modules = (config?.server as { modules?: unknown[] })?.modules || [];
    expect(modules).toHaveLength(2);
    expect(modules[0]).toBe(existingModule);
    expect(typeof modules[1]).toBe('function');
  });

  describe('orchestrion build-time instrumentation', () => {
    it('pushes the orchestrion plugin into the rollup config by default', async () => {
      const config = withMyTraceLight(solidStartConfig, {});
      const { hookFn } = callMyTraceLightNitroModule(config);
      const plugins: Array<{ name: string }> = [];
      await hookFn(nitroOptions, { plugins });
      expect(orchestrionRollupMock).toHaveBeenCalledWith({ buildTimeInstrumentation: undefined });
      expect(plugins.map(plugin => plugin.name)).toEqual([
        'mytracelight-orchestrion-plugin',
        'mytracelight-commonjs-interop',
      ]);
    });

    it('force-inlines the instrumented modules into server.externals by default', () => {
      const config = withMyTraceLight(solidStartConfig, {});
      const externals = (config?.server as { externals?: { inline?: string[] } })?.externals;
      expect(externals?.inline).toEqual(['mysql', 'ioredis', 'standard-as-callback']);
    });

    it('preserves and dedupes existing inline externals', () => {
      const config = withMyTraceLight(
        {
          ...solidStartConfig,
          server: {
            ...solidStartConfig.server,
            externals: { inline: ['ioredis', 'custom-dependency'] },
          },
        } as Parameters<typeof withMyTraceLight>[0],
        {},
      );
      const externals = (config?.server as { externals?: { inline?: string[] } })?.externals;
      expect(externals?.inline).toEqual(['ioredis', 'custom-dependency', 'mysql', 'standard-as-callback']);
    });

    it('sets the CommonJS interop options for the inlined drivers by default', () => {
      const config = withMyTraceLight(solidStartConfig, {});
      const commonJS = (config?.server as { commonJS?: Record<string, unknown> })?.commonJS;
      expect(commonJS).toEqual(commonJSInteropOptionsMock);
    });

    it('preserves user-provided CommonJS options', () => {
      const userRequireReturnsDefault = vi.fn();
      const config = withMyTraceLight(
        {
          ...solidStartConfig,
          server: {
            ...solidStartConfig.server,
            commonJS: { requireReturnsDefault: userRequireReturnsDefault },
          },
        } as Parameters<typeof withMyTraceLight>[0],
        {},
      );
      const commonJS = (config?.server as { commonJS?: Record<string, unknown> })?.commonJS;
      expect(commonJS).toEqual({
        requireReturnsDefault: userRequireReturnsDefault,
        ignoreTryCatch: commonJSInteropOptionsMock.ignoreTryCatch,
      });
    });

    it('adds an inert orchestrion plugin and skips externals when buildTimeInstrumentation is false', async () => {
      const config = withMyTraceLight(solidStartConfig, { buildTimeInstrumentation: false });
      const { hookFn } = callMyTraceLightNitroModule(config);
      const plugins: Array<{ name: string }> = [];
      await hookFn(nitroOptions, { plugins });
      expect(orchestrionRollupMock).not.toHaveBeenCalled();
      expect(plugins).toHaveLength(0);
      const externals = (config?.server as { externals?: { inline?: string[] } })?.externals;
      expect(externals).toBeUndefined();
      const commonJS = (config?.server as { commonJS?: Record<string, unknown> })?.commonJS;
      expect(commonJS).toBeUndefined();
    });
  });
});
