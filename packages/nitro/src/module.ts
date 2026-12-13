import { setTunnelDefaults } from '@mytracelight/core/server';
import type { NitroModule } from 'nitro/types';
import type { MyTraceLightNitroOptions } from './config';
import { setIsNitroDevServer } from './devServer';
import { instrumentServer } from './instruments/instrumentServer';
import { setupSourceMaps } from './sourceMaps';

/**
 * Creates a Nitro module to setup the MyTraceLight SDK.
 */
export function createNitroModule(mytracelightOptions?: MyTraceLightNitroOptions, mytracelightEnabledSourcemaps?: boolean): NitroModule {
  return {
    name: 'mytracelight',
    setup: nitro => {
      instrumentServer(nitro);
      setupSourceMaps(nitro, mytracelightOptions, mytracelightEnabledSourcemaps);

      // In dev, this process runs the dev server (Vite's for `vite dev`), which takes each request before Nitro handles
      // it. The SDK `--import` sets up its client, and the runtime plugin only reaches the client where Nitro runs.
      if (nitro.options.dev) {
        // These runners run Nitro in a worker that the `--import` sets up too, and that traces each request.
        // The `self` runner runs it in this process instead.
        const runner = nitro.options.devServer?.runner || process.env.NITRO_DEV_RUNNER || 'node-worker';
        if (runner === 'node-worker' || runner === 'node-process') {
          setIsNitroDevServer();
        }

        // `mytracelightTunnelBasePath` is set by `@mytracelight/solidstart`, whose app is served under Vite's `base`.
        const tunnelBasePath = nitro.options.runtimeConfig.mytracelightTunnelBasePath as string | undefined;
        setTunnelDefaults({ basePath: tunnelBasePath || nitro.options.baseURL });
      }
    },
  };
}
