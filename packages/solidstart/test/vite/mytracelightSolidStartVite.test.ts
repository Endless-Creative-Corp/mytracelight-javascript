import type { Plugin } from 'vite';
import * as bundlerPluginsVite from '@mytracelight/bundler-plugins/vite';
import { describe, expect, it, vi } from 'vitest';
import { mytracelightSolidStartVite } from '../../src/vite/mytracelightSolidStartVite';

vi.spyOn(console, 'log').mockImplementation(() => {
  /* noop */
});
vi.spyOn(console, 'warn').mockImplementation(() => {
  /* noop */
});

function getMyTraceLightSolidStartVitePlugins(options?: Parameters<typeof mytracelightSolidStartVite>[0]): Plugin[] {
  return mytracelightSolidStartVite({
    project: 'project',
    org: 'org',
    authToken: 'token',
    ...options,
  });
}

describe('mytracelightSolidStartVite()', () => {
  it('returns an array of vite plugins', () => {
    const plugins = getMyTraceLightSolidStartVitePlugins();
    const names = plugins.map(plugin => plugin.name);
    expect(names).toEqual([
      'mytracelight-solidstart-tunnel-base-path',
      'mytracelight-solidstart-build-instrumentation-file',
      'mytracelight-solidstart-update-source-map-setting',
      'mytracelight-vite-plugin',
      'mytracelight-vite-module-versions',
      'mytracelight-vite-upload-staging',
    ]);
  });

  it("only adds the bundler plugin for module versions if source maps upload isn't enabled", () => {
    const mytracelightVitePluginSpy = vi.spyOn(bundlerPluginsVite, 'mytracelightVitePlugin');
    mytracelightVitePluginSpy.mockClear();

    const plugins = getMyTraceLightSolidStartVitePlugins({ sourcemaps: { disable: true }, debug: true });
    const names = plugins.map(plugin => plugin.name);
    expect(names).toEqual([
      'mytracelight-solidstart-tunnel-base-path',
      'mytracelight-solidstart-build-instrumentation-file',
      'mytracelight-vite-plugin',
      'mytracelight-vite-module-versions',
      'mytracelight-vite-upload-staging',
    ]);
    expect(mytracelightVitePluginSpy).toHaveBeenCalledWith({
      debug: true,
      telemetry: false,
      sourcemaps: { upload: false, injectDebugIds: false },
      release: { inject: false, create: false, finalize: false, setCommits: false, deploy: false },
    });
  });

  it('returns only build-instrumentation-file plugin if `NODE_ENV` is development', async () => {
    const previousEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    const plugins = getMyTraceLightSolidStartVitePlugins({ sourcemaps: { disable: false } });
    const names = plugins.map(plugin => plugin.name);
    expect(names).toEqual(['mytracelight-solidstart-tunnel-base-path', 'mytracelight-solidstart-build-instrumentation-file']);

    process.env.NODE_ENV = previousEnv;
  });
});
