import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mytracelightEsbuildPlugin } from '../../src/bundler-plugin/esbuild';
import { mytracelightRollupPlugin } from '../../src/bundler-plugin/rollup';
import { mytracelightVitePlugin } from '../../src/bundler-plugin/vite';
import { mytracelightWebpackPlugin } from '../../src/bundler-plugin/webpack';

const orchestrionVite = vi.fn(() => ({ name: 'mytracelight-orchestrion-vite' }));
const orchestrionRollup = vi.fn(() => ({ name: 'mytracelight-orchestrion-rollup' }));
const orchestrionEsbuildSetup = vi.fn();
const orchestrionWebpackApply = vi.fn();
const mytracelightNitroVitePlugins = vi.fn((_options: unknown) => [{ name: 'mytracelight-nitro' }]);

vi.mock('@mytracelight/bundler-plugins/vite', () => ({ mytracelightVitePlugin: () => [{ name: 'mytracelight-vite' }] }));
vi.mock('@mytracelight/bundler-plugins/rollup', () => ({ mytracelightRollupPlugin: () => [{ name: 'mytracelight-rollup' }] }));
vi.mock('@mytracelight/bundler-plugins/esbuild', () => ({
  mytracelightEsbuildPlugin: () => ({ name: 'mytracelight-esbuild', setup: vi.fn() }),
}));
vi.mock('@mytracelight/bundler-plugins/webpack', () => ({ mytracelightWebpackPlugin: () => ({ apply: vi.fn() }) }));

vi.mock('@mytracelight/server-utils/orchestrion/vite', () => ({ mytracelightOrchestrionPlugin: () => orchestrionVite() }));
vi.mock('@mytracelight/server-utils/nitro/vite', () => ({
  mytracelightNitroVitePlugins: (options: unknown) => mytracelightNitroVitePlugins(options),
}));
vi.mock('@mytracelight/server-utils/orchestrion/rollup', () => ({ mytracelightOrchestrionPlugin: () => orchestrionRollup() }));
vi.mock('@mytracelight/server-utils/orchestrion/esbuild', () => ({
  mytracelightOrchestrionPlugin: () => ({ name: 'mytracelight-orchestrion-esbuild', setup: orchestrionEsbuildSetup }),
}));
vi.mock('@mytracelight/server-utils/orchestrion/webpack', () => ({
  mytracelightOrchestrionWebpackPlugin: () => ({ apply: orchestrionWebpackApply }),
}));

describe('@mytracelight/node bundler plugins', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // The wrappers always wire in the orchestrion plugin. Opting out via
  // `buildTimeInstrumentation: false` is handled inside the orchestrion plugin
  // itself (covered in @mytracelight/server-utils), which returns an inert plugin.
  it('vite includes the orchestrion plugin', () => {
    const plugins = mytracelightVitePlugin();
    expect(plugins.map(p => p.name)).toContain('mytracelight-orchestrion-vite');
  });

  it('vite includes the Nitro plugins with the `nitro` options', () => {
    const plugins = mytracelightVitePlugin({ nitro: { serverConfigFile: 'server/mytracelight.ts' } });

    expect(mytracelightNitroVitePlugins).toHaveBeenCalledWith({ serverConfigFile: 'server/mytracelight.ts' });
    expect(plugins.map(p => p.name)).toContain('mytracelight-nitro');
  });

  it('rollup includes the orchestrion plugin', () => {
    const plugins = mytracelightRollupPlugin();
    expect(plugins.map(p => p.name)).toContain('mytracelight-orchestrion-rollup');
  });

  it('esbuild runs the orchestrion setup', async () => {
    await mytracelightEsbuildPlugin().setup({} as never);
    expect(orchestrionEsbuildSetup).toHaveBeenCalledTimes(1);
  });

  it('webpack applies the orchestrion plugin', () => {
    mytracelightWebpackPlugin().apply({} as never);
    expect(orchestrionWebpackApply).toHaveBeenCalledTimes(1);
  });
});
