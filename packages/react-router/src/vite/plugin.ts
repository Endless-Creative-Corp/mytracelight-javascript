import { mytracelightOrchestrionPlugin } from '@mytracelight/server-utils/orchestrion/vite';
import type { ConfigEnv, Plugin } from 'vite';
import { getClientRelease, makeClientReleasePlugin } from './makeClientReleasePlugin';
import { makeConfigInjectorPlugin } from './makeConfigInjectorPlugin';
import { makeCustomMyTraceLightVitePlugins } from './makeCustomMyTraceLightVitePlugins';
import { makeEnableSourceMapsPlugin } from './makeEnableSourceMapsPlugin';
import { makeServerBuildCapturePlugin } from './makeServerBuildCapturePlugin';
import { makeTunnelBasePathPlugin } from './makeTunnelBasePathPlugin';
import type { MyTraceLightReactRouterBuildOptions } from './types';

/**
 * A Vite plugin for MyTraceLight that handles source map uploads and bundle size optimizations.
 *
 * @param options - Configuration options for the MyTraceLight Vite plugin
 * @param viteConfig - The Vite user config object
 * @returns An array of Vite plugins
 */
export async function mytracelightReactRouter(
  options: MyTraceLightReactRouterBuildOptions = {},
  viteConfig: ConfigEnv,
): Promise<Plugin[]> {
  const plugins: Plugin[] = [];

  plugins.push(makeConfigInjectorPlugin(options));
  plugins.push(makeServerBuildCapturePlugin());
  plugins.push(makeTunnelBasePathPlugin());

  if (process.env.NODE_ENV !== 'development' && viteConfig.command === 'build' && viteConfig.mode !== 'development') {
    plugins.push(mytracelightOrchestrionPlugin({ buildTimeInstrumentation: options.buildTimeInstrumentation }));
    plugins.push(makeEnableSourceMapsPlugin(options));

    // Building the MyTraceLight plugins loads `.env.mytracelight-build-plugin`, which can set `MYTRACELIGHT_RELEASE`, so the release is
    // resolved only after that.
    const mytracelightVitePlugins = await makeCustomMyTraceLightVitePlugins(options);
    const clientRelease = getClientRelease(options);
    if (clientRelease) {
      plugins.push(makeClientReleasePlugin(clientRelease));
    }
    plugins.push(...mytracelightVitePlugins);
  }

  return plugins;
}
