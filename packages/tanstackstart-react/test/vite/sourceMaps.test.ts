// @vitest-environment node
import type { MyTraceLightVitePluginInternalOptions } from '@mytracelight/bundler-plugins/vite';
import type { UserConfig } from 'vite';
import type { MyTraceLightTanstackStartOptions } from '../../src/vite/mytracelightTanstackStart';
import { mergeConfig } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as path from 'path';
import {
  createSourceMapState,
  getUpdatedSourceMapSettings,
  makeAddMyTraceLightVitePlugin,
  makeEnableSourceMapsVitePlugin,
  rewriteTanstackStartSource,
} from '../../src/vite/sourceMaps';

// MyTraceLight only turns source maps on when the plugin can upload them.
beforeEach(() => {
  vi.stubEnv('MYTRACELIGHT_AUTH_TOKEN', 'token');
  vi.stubEnv('MYTRACELIGHT_ORG', 'org');
  vi.stubEnv('MYTRACELIGHT_PROJECT', 'project');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const mockedMyTraceLightVitePlugin = {
  name: 'mytracelight-vite-debug-id-upload-plugin',
  writeBundle: vi.fn(),
};

let mytracelightVitePluginOptions: MyTraceLightVitePluginInternalOptions | undefined;

const mytracelightVitePluginSpy = vi.fn((options: MyTraceLightVitePluginInternalOptions) => {
  mytracelightVitePluginOptions = options;
  return [mockedMyTraceLightVitePlugin];
});

vi.mock('@mytracelight/bundler-plugins/vite', () => ({
  mytracelightVitePlugin: (options: MyTraceLightVitePluginInternalOptions) => mytracelightVitePluginSpy(options),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mytracelightVitePluginOptions = undefined;
});

describe('makeEnableSourceMapsVitePlugin()', () => {
  it('returns a plugin to enable source maps', () => {
    const sourceMapsConfigPlugins = makeEnableSourceMapsVitePlugin({});
    const enableSourceMapPlugin = sourceMapsConfigPlugins[0];

    expect(enableSourceMapPlugin?.name).toEqual('mytracelight-tanstackstart-react-source-maps');
    expect(enableSourceMapPlugin?.apply).toEqual('build');
    expect(enableSourceMapPlugin?.enforce).toEqual('post');
    expect(enableSourceMapPlugin?.config).toEqual(expect.any(Function));

    expect(sourceMapsConfigPlugins).toHaveLength(1);
  });

  it.each([
    { label: 'the user set no source maps', userConfig: {}, expected: true },
    { label: 'the user set `build.sourcemap`', userConfig: { build: { sourcemap: true } }, expected: false },
    { label: 'the user set `build.sourcemap: false`', userConfig: { build: { sourcemap: false } }, expected: false },
    {
      label: 'the user set `build.rolldownOptions.output.sourcemap`',
      userConfig: { build: { rolldownOptions: { output: { sourcemap: true } } } },
      expected: false,
    },
    {
      label: "an environment output sets `sourcemap: 'hidden'`",
      userConfig: { environments: { client: { build: { rolldownOptions: { output: { sourcemap: 'hidden' } } } } } },
      expected: true,
    },
    {
      label: 'an environment output sets `sourcemap: true`',
      userConfig: { environments: { client: { build: { rollupOptions: { output: { sourcemap: true } } } } } },
      expected: true,
    },
  ] as const)('records whether it enabled the source maps when $label', ({ userConfig, expected }) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const state = { ...createSourceMapState(), sdkEnabledSourceMaps: !expected };
    const plugin = makeEnableSourceMapsVitePlugin({}, state)[0]!;
    (plugin.config as (config: UserConfig) => UserConfig)(structuredClone(userConfig) as UserConfig);

    expect(state.sdkEnabledSourceMaps).toBe(expected);
  });

  it.each([undefined, false, true, 'hidden', 'inline'] as const)(
    'preserves user config without duplicating arrays when sourcemap is %s',
    sourcemap => {
      const plugin = makeEnableSourceMapsVitePlugin({})[0]!;
      const configHook = plugin.config as (config: UserConfig) => UserConfig;
      const userConfig: UserConfig = {
        optimizeDeps: { include: ['react'] },
        build: {
          sourcemap,
          outDir: 'custom-dist',
          rollupOptions: { plugins: [{ name: 'asset-transform' }] },
        },
      };

      const merged = mergeConfig(userConfig, configHook(userConfig));

      expect(merged).toEqual({
        optimizeDeps: { include: ['react'] },
        build: {
          sourcemap: sourcemap ?? 'hidden',
          outDir: 'custom-dist',
          rollupOptions: { plugins: [{ name: 'asset-transform' }] },
          rolldownOptions: { plugins: [{ name: 'asset-transform' }] },
        },
      });
    },
  );
});

describe('makeAddMyTraceLightVitePlugin()', () => {
  it('passes user-specified vite plugin options to vite plugin', () => {
    const errorHandler = vi.fn();
    makeAddMyTraceLightVitePlugin({
      org: 'my-org',
      authToken: 'my-token',
      mytracelightUrl: 'https://custom.mytracelight.my.id',
      headers: { 'X-Custom-Header': 'value' },
      silent: true,
      errorHandler,
      release: {
        name: 'my-release',
        inject: true,
        create: true,
        finalize: true,
        dist: 'dist-1',
      },
      sourcemaps: {
        assets: ['dist/**/*.js'],
        disable: false,
        ignore: ['node_modules/**'],
        filesToDeleteAfterUpload: ['baz/*.js'],
      },
      bundleSizeOptimizations: {
        excludeTracing: true,
      },
    });

    expect(mytracelightVitePluginOptions?.sourcemaps?.filesToDeleteAfterUpload).toEqual(['baz/*.js']);

    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        org: 'my-org',
        authToken: 'my-token',
        url: 'https://custom.mytracelight.my.id',
        headers: { 'X-Custom-Header': 'value' },
        silent: true,
        errorHandler,
        release: {
          name: 'my-release',
          inject: true,
          create: true,
          finalize: true,
          dist: 'dist-1',
        },
        bundleSizeOptimizations: {
          excludeTracing: true,
        },
      }),
    );
  });

  it('passes moduleMetadata and sourcemaps hooks to mytracelightVitePlugin', () => {
    const rewriteSources = (source: string): string => source;
    const resolveSourceMap = (artifactPath: string): string => `${artifactPath}.map`;

    makeAddMyTraceLightVitePlugin({
      moduleMetadata: { team: 'sdk' },
      sourcemaps: { rewriteSources, resolveSourceMap },
    });

    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        moduleMetadata: { team: 'sdk' },
        sourcemaps: expect.objectContaining({ rewriteSources, resolveSourceMap }),
      }),
    );
  });

  it('passes applicationKey to mytracelightVitePlugin', () => {
    makeAddMyTraceLightVitePlugin({
      applicationKey: 'my-app-key',
    });

    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        applicationKey: 'my-app-key',
      }),
    );
  });

  it('passes the raw `autoInstrument` option to mytracelightVitePlugin', () => {
    makeAddMyTraceLightVitePlugin({ autoInstrument: false });

    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith(expect.objectContaining({ autoInstrument: false }));
  });

  it.each([
    { name: 'client', consumer: 'client', expected: true },
    { name: 'ssr', consumer: 'server', expected: false },
    { name: 'nitro', consumer: 'server', expected: true },
  ] as const)(
    'applies the MyTraceLight Vite plugin to the $name environment of a Nitro build: $expected',
    ({ name, consumer, expected }) => {
      const mytracelightPlugin = makeAddMyTraceLightVitePlugin({}).find(
        plugin => plugin.name === mockedMyTraceLightVitePlugin.name,
      );
      const environment = { name, config: { consumer, environments: { client: {}, ssr: {}, nitro: {} } } };

      expect(mytracelightPlugin).toBeDefined();
      expect(
        (mytracelightPlugin?.applyToEnvironment as unknown as (env: typeof environment) => boolean)(environment),
      ).toBe(expected);
    },
  );

  describe('sdkDeleteSourceMaps', () => {
    /** Calls the option like the bundler plugin, which passes an environment with its own setting. */
    function decide(environment?: string): boolean | undefined {
      const { sdkDeleteSourceMaps } = mytracelightVitePluginOptions?.sourcemaps ?? {};
      return typeof sdkDeleteSourceMaps === 'function' ? sdkDeleteSourceMaps(environment) : sdkDeleteSourceMaps;
    }

    it('reads the state when the bundler plugin decides, not when the plugin is created', () => {
      const state = createSourceMapState();
      makeAddMyTraceLightVitePlugin({}, state);

      expect(decide()).toBeUndefined();
      state.sdkEnabledSourceMaps = true;
      expect(decide()).toBe(true);
    });

    it.each([
      {
        label: 'the SDK enabled the top-level source maps',
        state: { sdkEnabledSourceMaps: true, sdkEnabledNitroSourceMaps: false },
        expected: { top: true, ssr: undefined, nitro: undefined },
      },
      {
        label: 'the SDK enabled the Nitro source maps',
        state: { sdkEnabledSourceMaps: false, sdkEnabledNitroSourceMaps: true },
        expected: { top: undefined, ssr: undefined, nitro: true },
      },
      {
        label: 'the SDK enabled both',
        state: { sdkEnabledSourceMaps: true, sdkEnabledNitroSourceMaps: true },
        expected: { top: true, ssr: undefined, nitro: true },
      },
      {
        label: 'the user enabled all source maps',
        state: { sdkEnabledSourceMaps: false, sdkEnabledNitroSourceMaps: false },
        expected: { top: undefined, ssr: undefined, nitro: undefined },
      },
    ])('asks for deletion of the source maps the SDK enabled when $label', ({ state, expected }) => {
      makeAddMyTraceLightVitePlugin({}, state);

      expect({ top: decide(), ssr: decide('ssr'), nitro: decide('nitro') }).toEqual(expected);
    });

    // A client environment with its own setting was set by the user, because the SDK sets only the top level.
    it('keeps the source maps of an environment that the user configured', () => {
      makeAddMyTraceLightVitePlugin({}, { sdkEnabledSourceMaps: true, sdkEnabledNitroSourceMaps: true });

      expect(decide('client')).toBeUndefined();
    });

    it.each([
      [true, false, undefined],
      [false, true, true],
    ])(
      'ignores a user-set `deleteSourcemapsAfterUpload: %s` (SDK enabled the maps: %s)',
      (value, sdkEnabled, expected) => {
        makeAddMyTraceLightVitePlugin(
          { sourcemaps: { deleteSourcemapsAfterUpload: value } },
          { sdkEnabledSourceMaps: sdkEnabled, sdkEnabledNitroSourceMaps: sdkEnabled },
        );

        expect(mytracelightVitePluginOptions?.sourcemaps?.deleteSourcemapsAfterUpload).toBeUndefined();
        expect([decide(), decide('ssr'), decide('nitro')]).toEqual([expected, undefined, expected]);
      },
    );

    it('passes the new source map options through', () => {
      makeAddMyTraceLightVitePlugin({ sourcemaps: { upload: false, injectDebugIds: true, delete: false } });

      expect(mytracelightVitePluginOptions?.sourcemaps).toEqual(
        expect.objectContaining({ upload: false, injectDebugIds: true, delete: false }),
      );
    });

    it.each([{ delete: true }, { delete: false, deleteSourcemapsAfterUpload: true }] as const)(
      'passes no `deleteSourcemapsAfterUpload` and no `sdkDeleteSourceMaps` with %j',
      sourcemaps => {
        makeAddMyTraceLightVitePlugin({ sourcemaps }, { sdkEnabledSourceMaps: true, sdkEnabledNitroSourceMaps: true });

        expect(mytracelightVitePluginOptions?.sourcemaps?.deleteSourcemapsAfterUpload).toBeUndefined();
        expect(mytracelightVitePluginOptions?.sourcemaps?.sdkDeleteSourceMaps).toBeUndefined();
      },
    );

    it.each([[['dist/**/*.map']], [[]]])(
      'lets a user-set `filesToDeleteAfterUpload: %j` replace the deletion',
      files => {
        makeAddMyTraceLightVitePlugin(
          { sourcemaps: { filesToDeleteAfterUpload: files } },
          { sdkEnabledSourceMaps: true, sdkEnabledNitroSourceMaps: true },
        );

        expect(mytracelightVitePluginOptions?.sourcemaps?.filesToDeleteAfterUpload).toEqual(files);
        expect([decide(), decide('ssr'), decide('nitro')]).toEqual([undefined, undefined, undefined]);
      },
    );
  });

  it('passes rewriteSources to the vite plugin', () => {
    const customRewrite = (source: string) => source.replace(/^src\//, '');
    makeAddMyTraceLightVitePlugin({
      org: 'my-org',
      authToken: 'my-token',
      sourcemaps: {
        rewriteSources: customRewrite,
      },
    });

    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        sourcemaps: expect.objectContaining({
          rewriteSources: customRewrite,
        }),
      }),
    );
  });

  it('rewrites sources with the TanStack Start hook by default', () => {
    makeAddMyTraceLightVitePlugin({});

    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        sourcemaps: expect.objectContaining({ rewriteSources: rewriteTanstackStartSource }),
      }),
    );
  });

  it('sets the correct metaFramework in telemetry options', () => {
    makeAddMyTraceLightVitePlugin({
      org: 'my-org',
      authToken: 'my-token',
    });

    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        _metaOptions: {
          telemetry: {
            metaFramework: 'tanstackstart-react',
          },
        },
      }),
    );
  });

  it('passes reactComponentAnnotation options to the vite plugin', () => {
    makeAddMyTraceLightVitePlugin({
      reactComponentAnnotation: {
        enabled: true,
        ignoredComponents: ['MyIgnoredComponent'],
      },
    });

    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        reactComponentAnnotation: {
          enabled: true,
          ignoredComponents: ['MyIgnoredComponent'],
        },
      }),
    );
  });

  it("leaves out the bundler plugin's transform plugin, because the SDK adds its own", () => {
    mytracelightVitePluginSpy.mockReturnValueOnce([
      mockedMyTraceLightVitePlugin,
      { name: 'mytracelight-vite-transform' },
    ] as never);

    const plugins = makeAddMyTraceLightVitePlugin({ reactComponentAnnotation: { enabled: true } });

    expect(plugins.map(plugin => plugin.name)).toEqual(['mytracelight-vite-debug-id-upload-plugin']);
  });

  it('passes undefined reactComponentAnnotation values when not configured', () => {
    makeAddMyTraceLightVitePlugin({});

    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        reactComponentAnnotation: {
          enabled: undefined,
          ignoredComponents: undefined,
        },
      }),
    );
  });
});

describe('getUpdatedSourceMapSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('should keep sourcemap as false and emit warning when explicitly disabled', () => {
    const result = getUpdatedSourceMapSettings({ build: { sourcemap: false } });

    expect(result).toBe(false);
    // eslint-disable-next-line no-console
    expect(console.warn).toHaveBeenCalled();
  });

  it.each([
    ['hidden', 'hidden'],
    ['inline', 'inline'],
    [true, true],
  ] as const)('should keep sourcemap as %s when explicitly set', (input, expected) => {
    const result = getUpdatedSourceMapSettings({ build: { sourcemap: input } });

    expect(result).toBe(expected);
  });

  it.each([true, false, 'hidden'] as const)(
    'should keep `build.sourcemap` unset when `build.rolldownOptions.output.sourcemap` is %s',
    sourcemap => {
      const result = getUpdatedSourceMapSettings(
        { build: { rolldownOptions: { output: { sourcemap } } } },
        { debug: true },
      );

      expect(result).toBeUndefined();
      // eslint-disable-next-line no-console
      expect(console.log).toHaveBeenCalledWith(
        '[MyTraceLight] We discovered `vite.build.rolldownOptions.output.sourcemap`, which overrides `vite.build.sourcemap`. MyTraceLight will keep this source map setting.',
      );
    },
  );

  it('should set sourcemap to hidden when not configured', () => {
    const result = getUpdatedSourceMapSettings({});

    expect(result).toBe('hidden');
  });

  it.each([true, false])('should set sourcemap to hidden with `sourcemaps.delete: %s`', value => {
    expect(getUpdatedSourceMapSettings({}, { sourcemaps: { delete: value } })).toBe('hidden');
  });

  it.each<[Record<string, string>, MyTraceLightTanstackStartOptions, 'hidden' | undefined]>([
    [{ MYTRACELIGHT_AUTH_TOKEN: '' }, {}, undefined],
    [{ MYTRACELIGHT_ORG: '' }, {}, undefined],
    [{ MYTRACELIGHT_PROJECT: '' }, {}, undefined],
    [{ MYTRACELIGHT_AUTH_TOKEN: '' }, { authToken: 'token' }, 'hidden'],
    [{ MYTRACELIGHT_ORG: '', MYTRACELIGHT_AUTH_TOKEN: 'mtlorg_token' }, {}, 'hidden'],
    [{ MYTRACELIGHT_AUTH_TOKEN: '' }, { sourcemaps: { delete: false } }, 'hidden'],
    [{ MYTRACELIGHT_AUTH_TOKEN: '' }, { sourcemaps: { upload: false, delete: false } }, 'hidden'],
  ])('with the environment %j and the options %j it sets unset source maps to %s', (env, options, expected) => {
    for (const [key, value] of Object.entries(env)) {
      vi.stubEnv(key, value);
    }
    expect(getUpdatedSourceMapSettings({}, options)).toBe(expected);
  });

  it.each([
    [undefined, 'removed from'],
    [true, 'removed from'],
    [false, 'kept in'],
  ] as const)('should log where the source maps go with `sourcemaps.delete: %s`', (value, expected) => {
    getUpdatedSourceMapSettings({}, { debug: true, sourcemaps: { delete: value } });

    // eslint-disable-next-line no-console
    expect(console.log).toHaveBeenCalledWith(
      `[MyTraceLight] Enabled source map generation in the build options with \`vite.build.sourcemap: 'hidden'\`. The source maps will be ${expected} the build output.`,
    );
  });

  it('should keep an explicit setting with `sourcemaps.delete: true`', () => {
    expect(getUpdatedSourceMapSettings({ build: { sourcemap: true } }, { sourcemaps: { delete: true } })).toBe(true);
  });
});

describe('rewriteTanstackStartSource', () => {
  const projectRoot = path.resolve('/projects/shop');

  beforeEach(() => {
    vi.spyOn(process, 'cwd').mockReturnValue(projectRoot);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    {
      label: 'a server function split from a route',
      source: '../../../src/routes/index.tsx?tss-serverfn-split',
      mapDir: '.output/server/_ssr',
      expected: 'src/routes/index.tsx',
    },
    {
      label: 'a route component split for the client',
      source: '../../../src/routes/users.$userId.tsx?tsr-split=component',
      mapDir: '.output/public/assets',
      expected: 'src/routes/users.$userId.tsx',
    },
    {
      label: 'a dependency',
      source: '../../node_modules/.pnpm/h3@2.0.2/node_modules/h3/dist/index.mjs',
      mapDir: '.output/server',
      expected: 'node_modules/.pnpm/h3@2.0.2/node_modules/h3/dist/index.mjs',
    },
    {
      label: 'a source that climbs fewer directories than the map is deep',
      source: '../shared/format-price.ts',
      mapDir: '.output/server/chunks/build',
      expected: '.output/server/chunks/shared/format-price.ts',
    },
  ])('makes the path of $label relative to the project root', ({ source, mapDir, expected }) => {
    expect(rewriteTanstackStartSource(source, {}, { mapDir: path.join(projectRoot, mapDir) })).toBe(expected);
  });

  it('keeps sources that are no file paths', () => {
    const mapDir = path.join(projectRoot, '.output/server');

    expect(rewriteTanstackStartSource('virtual:#nitro/virtual/plugins', {}, { mapDir })).toBe(
      'virtual:#nitro/virtual/plugins',
    );
  });

  it('resolves sources from the project root without a map directory', () => {
    expect(rewriteTanstackStartSource('src/routes/index.tsx?tss-serverfn-split', {})).toBe('src/routes/index.tsx');
  });
});
