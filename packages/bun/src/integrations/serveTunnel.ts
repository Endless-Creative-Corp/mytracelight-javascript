import { makeServeTunnelIntegration } from '@mytracelight/server-utils';
import { instrumentBunServers } from '../tunnelServer';

/**
 * Lets your server forward the events of a browser SDK set up with `tunnel: true` to MyTraceLight.
 *
 * With this integration on the server and `tunnel: true` in the browser `init`, the browser sends its events to your
 * own server instead of MyTraceLight, where ad-blockers can't drop them, and your server forwards them to MyTraceLight.
 *
 * `Bun.serve` (including a default-exported server) and `node:http` servers answer the tunnel requests before the
 * app sees them. A server started before `init` isn't covered. To serve them from your own code instead, set
 * `intercept: false` and call `handleTunnelRequestIfMatched`.
 *
 * By default only envelopes for the server's own DSN are forwarded.
 *
 * @example
 * ```js
 * // Server
 * MyTraceLight.init({
 *   dsn: '__DSN__',
 *   integrations: [MyTraceLight.serveTunnelIntegration()],
 * });
 *
 * // Browser
 * MyTraceLight.init({
 *   dsn: '__DSN__',
 *   tunnel: true,
 * });
 * ```
 */
export const serveTunnelIntegration = makeServeTunnelIntegration(instrumentBunServers);
