import type { Options } from '@mytracelight/core';
import { applyBrowserTunnelDefaults, GLOBAL_OBJ } from '@mytracelight/core';

/** Set by `mytracelightSvelteKit()` to the app's `paths.base`. */
export const TUNNEL_BASE_PATH_GLOBAL = '__mytracelight_sveltekit_base_path';

/**
 * Returns the app's `paths.base`, once a module `mytracelightSvelteKit()` prepends it to has loaded.
 */
export function getTunnelBasePath(): string | undefined {
  return (GLOBAL_OBJ as { [TUNNEL_BASE_PATH_GLOBAL]?: string })[TUNNEL_BASE_PATH_GLOBAL];
}

/**
 * Sends to the managed tunnel under the app's base path, which SvelteKit requires for every request it handles.
 * A `basePath` the user set wins.
 */
export function applyTunnelBasePath(options: Pick<Options, 'tunnel'>): void {
  options.tunnel = applyBrowserTunnelDefaults(options.tunnel, { basePath: getTunnelBasePath() });
}
