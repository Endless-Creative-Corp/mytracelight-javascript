import { handleTunnelRequest } from '@mytracelight/core';

export interface CreateMyTraceLightTunnelRouteOptions {
  /**
   * DSNs whose envelopes the route forwards, in addition to the DSN of the server SDK. It rejects envelopes for other
   * DSNs with a 403. Defaults to the DSNs `serveTunnelIntegration` allows.
   */
  allowedDsns?: string[];
}

type TunnelRouteHandler = (request: Request) => Promise<Response>;

/**
 * Creates a route handler for the `tunnelRoute`, like `POST`, but with your own DSN allowlist.
 *
 * In most cases, use `export { POST } from '@mytracelight/nextjs/tunnel'` instead. Use this function only if the route must
 * accept DSNs other than the one of the server SDK, for example a different browser DSN.
 *
 * @example
 * ```ts
 * // app/mytracelight-tunnel/route.ts
 * import { createMyTraceLightTunnelRoute } from '@mytracelight/nextjs/tunnel';
 *
 * export const { POST } = createMyTraceLightTunnelRoute({
 *   allowedDsns: ['https://public@o0.ingest.mytracelight.my.id/0'],
 * });
 * ```
 *
 * @deprecated Set `tunnel: true` in the browser `MyTraceLight.init` and add `serveTunnelIntegration({ allowedDsns })` to the
 * server `MyTraceLight.init` instead.
 */
export function createMyTraceLightTunnelRoute(options: CreateMyTraceLightTunnelRouteOptions = {}): { POST: TunnelRouteHandler } {
  const allowedDsns = options.allowedDsns?.length ? options.allowedDsns.map(dsn => dsn.trim()) : undefined;

  return {
    POST: request => handleTunnelRequest(request, { allowedDsns }),
  };
}

/**
 * Route handler of the managed tunnel on Vercel, which `withMyTraceLightConfig` writes to `app/mytracelight-tunnel/route.js` in
 * Vercel builds. It forwards MyTraceLight envelopes to MyTraceLight, but not the request headers (such as cookies).
 *
 * It accepts envelopes for the DSN of the server SDK, and the DSNs `serveTunnelIntegration` allows. Your own
 * `app/mytracelight-tunnel/route.ts` with it is used instead of the generated one.
 *
 * @example
 * ```ts
 * // app/mytracelight-tunnel/route.ts
 * export { POST } from '@mytracelight/nextjs/tunnel';
 * ```
 */
export const POST: TunnelRouteHandler = request => handleTunnelRequest(request);
