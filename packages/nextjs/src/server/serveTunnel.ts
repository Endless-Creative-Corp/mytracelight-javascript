import type { ServerTunnelOptions } from '@mytracelight/core';
import { serveTunnelIntegration as nodeServeTunnelIntegration } from '@mytracelight/node';

export function serveTunnelIntegration(options: ServerTunnelOptions = {}) {
  const isVercelDeployment = !!process.env.VERCEL && process.env.VERCEL_ENV !== 'development';

  return nodeServeTunnelIntegration({
    ...options,
    // Let the generated Next.js route complete Vercel's invocation lifecycle.
    intercept: options.intercept ?? !isVercelDeployment,
  });
}
