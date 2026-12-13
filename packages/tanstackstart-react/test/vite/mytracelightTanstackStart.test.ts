import { warnOnIgnoredAutoInstrumentOption } from '@mytracelight/bundler-plugins/core';
import type { Plugin } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTransformPlugin } from '../../src/vite/autoInstrumentMiddleware';
import { mytracelightTanstackStart, type MyTraceLightTanstackStartOptions } from '../../src/vite/mytracelightTanstackStart';
import { makeServerInstrumentationPlugin } from '../../src/vite/serverInstrumentation';
import { makeAddMyTraceLightVitePlugin } from '../../src/vite/sourceMaps';
import { makeServerEntryTunnelPlugin, makeTunnelRoutePlugin } from '../../src/vite/tunnelRoute';

const mockMyTraceLightVitePlugin: Plugin = {
  name: 'mytracelight-vite-debug-id-upload-plugin',
  writeBundle: vi.fn(),
};

const mockEnableSourceMapsPlugin: Plugin = {
  name: 'mytracelight-tanstackstart-react-source-maps',
  apply: 'build',
  enforce: 'post',
  config: vi.fn(),
};

const mockComposeNitroServiceSourceMapsPlugin: Plugin = {
  name: 'mytracelight-tanstackstart-nitro-service-source-maps',
  apply: 'build',
  load: vi.fn(),
};

const mockEnableNitroSourceMapsPlugin: Plugin = {
  name: 'mytracelight-tanstackstart-nitro-source-maps',
  apply: 'build',
};

const mockServerInstrumentationPlugin: Plugin = {
  name: 'mytracelight-tanstackstart-server-instrumentation',
  apply: 'build',
};

const mockMiddlewarePlugin: Plugin = {
  name: 'mytracelight-vite-transform',
  apply: 'build',
  transform: vi.fn(),
};

const mockTunnelRoutePlugin: Plugin = {
  name: 'mytracelight-tanstackstart-tunnel-route',
  enforce: 'pre',
  transform: vi.fn(),
};

const mockServerEntryTunnelPlugin: Plugin = {
  name: 'mytracelight-tanstackstart-server-entry-tunnel',
  enforce: 'pre',
  load: vi.fn(),
};

const mockTunnelBasePathPlugin: Plugin = {
  name: 'mytracelight-tanstackstart-tunnel-base-path',
};

const mockRoutePatternPlugin: Plugin = {
  name: 'mytracelight-tanstackstart-route-patterns',
  enforce: 'pre',
  config: vi.fn(),
};

// Stub the orchestrion plugin so these stay pure wiring tests (no apm code transformer pulled in).
// Mirror the real plugin's contract: `buildTimeInstrumentation: false` yields the inert variant.
const orchestrionVite = vi.fn((options?: { buildTimeInstrumentation?: boolean }) => ({
  name: options?.buildTimeInstrumentation === false ? 'mytracelight-orchestrion-disabled' : 'mytracelight-orchestrion-vite',
}));
vi.mock('@mytracelight/server-utils/orchestrion/vite', () => ({
  mytracelightOrchestrionPlugin: (options?: { buildTimeInstrumentation?: boolean }) => orchestrionVite(options),
}));

const mockOrchestrionPlugin: Plugin = { name: 'mytracelight-orchestrion-vite' };

vi.mock('../../src/vite/routePatterns', () => ({
  makeRoutePatternPlugin: vi.fn(() => mockRoutePatternPlugin),
}));

vi.mock('../../src/vite/sourceMaps', () => ({
  createSourceMapState: vi.fn(() => ({ sdkEnabledSourceMaps: false, sdkEnabledNitroSourceMaps: false })),
  makeAddMyTraceLightVitePlugin: vi.fn(() => [mockMyTraceLightVitePlugin]),
  makeEnableSourceMapsVitePlugin: vi.fn(() => [mockEnableSourceMapsPlugin]),
}));

vi.mock('../../src/vite/nitroSourceMaps', () => ({
  makeComposeNitroServiceSourceMapsPlugin: vi.fn(() => mockComposeNitroServiceSourceMapsPlugin),
  makeEnableNitroSourceMapsPlugin: vi.fn(() => mockEnableNitroSourceMapsPlugin),
}));

vi.mock('../../src/vite/serverInstrumentation', () => ({
  makeServerInstrumentationPlugin: vi.fn(() => mockServerInstrumentationPlugin),
}));

vi.mock('@mytracelight/bundler-plugins/core', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  warnOnIgnoredAutoInstrumentOption: vi.fn(),
}));

vi.mock('../../src/vite/autoInstrumentMiddleware', () => ({
  makeTransformPlugin: vi.fn((options: MyTraceLightTanstackStartOptions) =>
    options.autoInstrument === false || options.autoInstrumentMiddleware === false ? undefined : mockMiddlewarePlugin,
  ),
}));

const getRuntimeRelease = vi.fn<(options: MyTraceLightTanstackStartOptions) => string | undefined>(() => undefined);
vi.mock('../../src/vite/release', () => ({
  getRuntimeRelease: (options: MyTraceLightTanstackStartOptions) => getRuntimeRelease(options),
}));

vi.mock('../../src/vite/tunnelRoute', () => ({
  makeTunnelRoutePlugin: vi.fn(() => mockTunnelRoutePlugin),
  makeServerEntryTunnelPlugin: vi.fn(() => mockServerEntryTunnelPlugin),
  makeTunnelBasePathPlugin: vi.fn(() => ({ plugin: mockTunnelBasePathPlugin, getBasePath: () => '' })),
}));

describe('mytracelightTanstackStart()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NODE_ENV = 'production';
  });

  afterEach(() => {
    process.env.NODE_ENV = 'production';
  });

  describe('source maps', () => {
    it('returns source maps plugins in production mode', () => {
      const plugins = mytracelightTanstackStart({ autoInstrument: false });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockEnableSourceMapsPlugin,
        mockEnableNitroSourceMapsPlugin,
        mockMyTraceLightVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });

    it('returns no build-time plugins in development mode when tunnelRoute is not configured', () => {
      process.env.NODE_ENV = 'development';

      const plugins = mytracelightTanstackStart({ autoInstrument: false });

      expect(plugins).toEqual([mockRoutePatternPlugin, mockTunnelBasePathPlugin, mockServerEntryTunnelPlugin]);
    });

    it('returns only the tunnel route plugin in development mode when tunnelRoute is configured', () => {
      process.env.NODE_ENV = 'development';

      const plugins = mytracelightTanstackStart({
        autoInstrument: false,
        tunnelRoute: { allowedDsns: ['https://public@o0.ingest.mytracelight.my.id/0'] },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockTunnelRoutePlugin,
      ]);
    });

    it('returns MyTraceLight Vite plugins but not enable source maps plugin when sourcemaps.disable is true', () => {
      const plugins = mytracelightTanstackStart({
        autoInstrument: false,
        sourcemaps: { disable: true },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockMyTraceLightVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });

    it('returns MyTraceLight Vite plugins but not enable source maps plugin when sourcemaps.disable is "disable-upload"', () => {
      const plugins = mytracelightTanstackStart({
        autoInstrument: false,
        sourcemaps: { disable: 'disable-upload' },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockMyTraceLightVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });

    it.each([{ upload: false }, { injectDebugIds: false }, { injectDebugIds: false, delete: false }])(
      'returns no enable source maps plugin with sourcemaps %j',
      sourcemaps => {
        const plugins = mytracelightTanstackStart({ autoInstrument: false, sourcemaps });

        expect(plugins).not.toContain(mockEnableSourceMapsPlugin);
        expect(plugins).not.toContain(mockEnableNitroSourceMapsPlugin);
        expect(plugins).toContain(mockMyTraceLightVitePlugin);
      },
    );

    it.each([{ upload: false, delete: false }, { delete: true }, { disable: true, upload: true }])(
      'returns the enable source maps plugins with sourcemaps %j',
      sourcemaps => {
        const plugins = mytracelightTanstackStart({ autoInstrument: false, sourcemaps });

        expect(plugins).toContain(mockEnableSourceMapsPlugin);
        expect(plugins).toContain(mockEnableNitroSourceMapsPlugin);
      },
    );

    it('returns MyTraceLight Vite plugins and enable source maps plugin when sourcemaps.disable is false', () => {
      const plugins = mytracelightTanstackStart({
        autoInstrument: false,
        sourcemaps: { disable: false },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockEnableSourceMapsPlugin,
        mockEnableNitroSourceMapsPlugin,
        mockMyTraceLightVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });
  });

  describe('middleware auto-instrumentation', () => {
    it('includes middleware plugin by default', () => {
      const plugins = mytracelightTanstackStart({ sourcemaps: { disable: true } });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockMyTraceLightVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
        mockMiddlewarePlugin,
      ]);
    });

    it('includes middleware plugin when autoInstrumentMiddleware is true', () => {
      const plugins = mytracelightTanstackStart({
        autoInstrumentMiddleware: true,
        sourcemaps: { disable: true },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockMyTraceLightVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
        mockMiddlewarePlugin,
      ]);
    });

    it('does not include middleware plugin when autoInstrumentMiddleware is false', () => {
      const plugins = mytracelightTanstackStart({
        autoInstrumentMiddleware: false,
        sourcemaps: { disable: true },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockMyTraceLightVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });

    it('includes the transform plugin in development mode', () => {
      process.env.NODE_ENV = 'development';

      expect(mytracelightTanstackStart()).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockMiddlewarePlugin,
      ]);
    });

    it('turns off the middleware plugin with `autoInstrument: false`', () => {
      expect(mytracelightTanstackStart({ autoInstrument: false })).not.toContain(mockMiddlewarePlugin);
    });

    it('warns that `autoInstrumentMiddleware` is ignored with `autoInstrument`', () => {
      mytracelightTanstackStart({ autoInstrument: { middleware: true }, autoInstrumentMiddleware: false });

      expect(warnOnIgnoredAutoInstrumentOption).toHaveBeenCalledWith(
        'autoInstrumentMiddleware',
        'autoInstrument.middleware',
      );
    });

    it.each([[{ autoInstrumentMiddleware: false }], [{ autoInstrument: { middleware: false } }]])(
      'does not warn with only one of the options: %j',
      options => {
        mytracelightTanstackStart(options);

        expect(warnOnIgnoredAutoInstrumentOption).not.toHaveBeenCalled();
      },
    );

    it('passes the options to makeTransformPlugin', () => {
      const options = { debug: true, reactComponentAnnotation: { enabled: true }, sourcemaps: { disable: true } };
      mytracelightTanstackStart(options);

      expect(makeTransformPlugin).toHaveBeenCalledWith(options);
    });
  });

  describe('release', () => {
    it('hands the release to the server entry and keeps the bundler plugin from injecting it', () => {
      getRuntimeRelease.mockReturnValueOnce('my-app@1.2.3');
      const options: MyTraceLightTanstackStartOptions = { release: { create: false }, sourcemaps: { disable: true } };

      mytracelightTanstackStart(options);

      expect(getRuntimeRelease).toHaveBeenCalledWith(options);
      expect(makeServerEntryTunnelPlugin).toHaveBeenCalledWith(undefined, expect.any(Function), 'my-app@1.2.3');
      expect(makeServerInstrumentationPlugin).toHaveBeenCalledWith({ debug: undefined, release: 'my-app@1.2.3' });
      expect(makeAddMyTraceLightVitePlugin).toHaveBeenCalledWith(
        {
          release: { create: false, name: 'my-app@1.2.3', inject: false },
          sourcemaps: { disable: true },
        },
        expect.any(Object),
      );
    });

    it('passes the options to the bundler plugin as they are without a release to hand over', () => {
      const options: MyTraceLightTanstackStartOptions = { release: { name: 'my-app@1.2.3', inject: false } };

      mytracelightTanstackStart(options);

      expect(makeServerEntryTunnelPlugin).toHaveBeenCalledWith(undefined, expect.any(Function), undefined);
      expect(makeAddMyTraceLightVitePlugin).toHaveBeenCalledWith(options, expect.any(Object));
    });

    it('resolves no release in development mode', () => {
      process.env.NODE_ENV = 'development';

      mytracelightTanstackStart({ release: { name: 'my-app@1.2.3' } });

      expect(getRuntimeRelease).not.toHaveBeenCalled();
      expect(makeServerEntryTunnelPlugin).toHaveBeenCalledWith(undefined, expect.any(Function), undefined);
    });
  });

  describe('managed tunnel route', () => {
    it('includes the managed tunnel route plugin in production when configured', () => {
      const plugins = mytracelightTanstackStart({
        tunnelRoute: {
          allowedDsns: ['https://public@o0.ingest.mytracelight.my.id/0'],
          path: '/monitor',
        },
        sourcemaps: { disable: true },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockTunnelRoutePlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockMyTraceLightVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
        mockMiddlewarePlugin,
      ]);
    });

    it('passes tunnelRoute options through to the tunnel route plugin', () => {
      const options: MyTraceLightTanstackStartOptions = {
        tunnelRoute: {
          allowedDsns: ['https://public@o0.ingest.mytracelight.my.id/0'],
          path: '/monitor' as const,
        },
        sourcemaps: { disable: true },
      };

      mytracelightTanstackStart(options);

      expect(makeTunnelRoutePlugin).toHaveBeenCalledWith(options.tunnelRoute, undefined);
      expect(makeServerEntryTunnelPlugin).toHaveBeenCalledWith(options.tunnelRoute, expect.any(Function), undefined);
    });

    it('warns once that `tunnelRoute` is deprecated', async () => {
      // The warning is shown once per process, so this needs a module that hasn't warned yet.
      vi.resetModules();
      const { mytracelightTanstackStart: freshMyTraceLightTanstackStart } = await import('../../src/vite/mytracelightTanstackStart');
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      freshMyTraceLightTanstackStart({ sourcemaps: { upload: false, injectDebugIds: false } });
      expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('`tunnelRoute` option is deprecated'));

      freshMyTraceLightTanstackStart({ tunnelRoute: true, sourcemaps: { upload: false, injectDebugIds: false } });
      freshMyTraceLightTanstackStart({ tunnelRoute: '/monitor', sourcemaps: { upload: false, injectDebugIds: false } });

      expect(warnSpy).toHaveBeenCalledOnce();
      expect(warnSpy).toHaveBeenCalledWith(
        '[@mytracelight/tanstackstart-react] The `tunnelRoute` option is deprecated. Set `tunnel: true` in the browser `MyTraceLight.init` and add `serveTunnelIntegration()` to the server `MyTraceLight.init` instead.',
      );
      warnSpy.mockRestore();
    });
  });

  describe('server instrumentation', () => {
    it('passes debug through to the server instrumentation plugin', () => {
      mytracelightTanstackStart({ debug: true, sourcemaps: { disable: true } });

      expect(makeServerInstrumentationPlugin).toHaveBeenCalledWith({ debug: true });
    });

    it('does not add the server instrumentation plugin in development mode', () => {
      process.env.NODE_ENV = 'development';

      mytracelightTanstackStart({ sourcemaps: { disable: true } });

      expect(makeServerInstrumentationPlugin).not.toHaveBeenCalled();
    });
  });

  describe('orchestrion build-time instrumentation', () => {
    it('adds the orchestrion plugin by default', () => {
      const plugins = mytracelightTanstackStart({ sourcemaps: { disable: true } });

      expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: undefined });
      expect(plugins.map(plugin => plugin.name)).toContain('mytracelight-orchestrion-vite');
    });

    it('does not add the orchestrion plugin in development mode', () => {
      process.env.NODE_ENV = 'development';

      const plugins = mytracelightTanstackStart({ sourcemaps: { disable: true } });

      // Orchestrion force-bundles the instrumented (CommonJS) deps via `ssr.noExternal`, which the
      // `vite dev` SSR module runner can't evaluate — so it's a production-only transform.
      expect(orchestrionVite).not.toHaveBeenCalled();
      expect(plugins.map(plugin => plugin.name)).not.toContain('mytracelight-orchestrion-vite');
    });

    it('adds an inert orchestrion plugin when `buildTimeInstrumentation` is `false`', () => {
      const plugins = mytracelightTanstackStart({ buildTimeInstrumentation: false, sourcemaps: { disable: true } });
      const pluginNames = plugins.map(plugin => plugin.name);

      expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: false });
      expect(pluginNames).toContain('mytracelight-orchestrion-disabled');
      expect(pluginNames).not.toContain('mytracelight-orchestrion-vite');
    });
  });
});
