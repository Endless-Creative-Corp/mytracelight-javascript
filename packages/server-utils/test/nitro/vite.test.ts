import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mytracelightNitroVitePlugins } from '../../src/nitro/vite';

const mytracelightNitroModule = { name: 'mytracelight', setup: vi.fn() };
const createMyTraceLightNitroModule = vi.fn((_options: unknown, _createOptions: unknown) => mytracelightNitroModule);

vi.mock('../../src/nitro/module', () => ({
  createMyTraceLightNitroModule: (options: unknown, createOptions: unknown) =>
    createMyTraceLightNitroModule(options, createOptions),
}));

describe('mytracelightNitroVitePlugins', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('installs the MyTraceLight Nitro module through its `nitro` property', () => {
    const nitroPlugin = mytracelightNitroVitePlugins({ serverConfigFile: 'server/mytracelight.ts' }).find(
      p => p.name === 'mytracelight-nitro',
    );

    expect(createMyTraceLightNitroModule).toHaveBeenCalledWith(
      { serverConfigFile: 'server/mytracelight.ts' },
      { installedBy: 'vite' },
    );
    expect(nitroPlugin).toHaveProperty('nitro', mytracelightNitroModule);
  });

  describe('source maps', () => {
    function setupNitroSourceMaps(layers: { config?: Record<string, unknown> | null }[] | undefined) {
      const plugin = mytracelightNitroVitePlugins().find(p => p.name === 'mytracelight-nitro-source-maps') as unknown as {
        nitro: { setup: (nitro: unknown) => void };
      };
      const options = { sourcemap: false as boolean | undefined, experimental: {}, _c12: layers && { layers } };
      plugin.nitro.setup({ options });
      return options;
    }

    it("unsets Nitro's `sourcemap` so that the Vite config controls it", () => {
      expect(setupNitroSourceMaps([{ config: { preset: 'node-server' } }, { config: null }]).sourcemap).toBeUndefined();
    });

    it.each([
      { sourcemap: false },
      { sourcemap: true },
      { rollupConfig: { output: { sourcemap: 'hidden' } } },
      { rolldownConfig: { output: { sourcemap: false } } },
    ])("keeps Nitro's `sourcemap` when a Nitro config source sets %o", config => {
      expect(setupNitroSourceMaps([{ config: {} }, { config }]).sourcemap).toBe(false);
    });

    it("keeps Nitro's `sourcemap` without the Nitro config sources", () => {
      expect(setupNitroSourceMaps(undefined).sourcemap).toBe(false);
    });

    it.each([[[{ config: {} }]], [[{ config: { sourcemap: true } }]], [undefined]])(
      'keeps `sourcesContent` in the source maps of Nitro (layers: %o)',
      layers => {
        expect(setupNitroSourceMaps(layers).experimental).toEqual({ sourcemapMinify: false });
      },
    );
  });
});
