import type { BrowserTunnelOptions, Options } from '@mytracelight/core';
import { applyBrowserTunnelDefaults, GLOBAL_OBJ } from '@mytracelight/core';

/** Set by the MyTraceLight Astro integration from the `base` and `trailingSlash` config. */
export const TUNNEL_OPTIONS_GLOBAL = '__mytracelight_astro_tunnel_options';

/**
 * Serves the managed tunnel under the app's base path and with Astro's trailing slash policy, which Astro enforces
 * before any middleware runs. Options the user set win.
 */
export function applyAstroTunnelOptions(options: Pick<Options, 'tunnel'>): void {
  const astroTunnelOptions = (GLOBAL_OBJ as { [TUNNEL_OPTIONS_GLOBAL]?: BrowserTunnelOptions })[TUNNEL_OPTIONS_GLOBAL];
  options.tunnel = applyBrowserTunnelDefaults(options.tunnel, astroTunnelOptions);
}
