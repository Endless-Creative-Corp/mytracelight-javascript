import { type Plugin } from 'vite';
import type { MyTraceLightReactRouterBuildOptions } from './types';

/**
 * Creates a Vite plugin that injects the MyTraceLight options into the global Vite config.
 * This ensures the mytracelightConfig is available to other components that need access to it,
 * like the buildEnd hook.
 *
 * @param options - Configuration options for the MyTraceLight Vite plugin
 * @returns A Vite plugin that injects mytracelightConfig into the global config
 */
export function makeConfigInjectorPlugin(options: MyTraceLightReactRouterBuildOptions): Plugin {
  return {
    name: 'mytracelight-react-router-config-injector',
    enforce: 'pre',
    config(config) {
      return {
        ...config,
        mytracelightConfig: options,
      };
    },
  };
}
