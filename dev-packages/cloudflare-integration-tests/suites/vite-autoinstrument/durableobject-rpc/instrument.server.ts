import { defineCloudflareOptions } from '@mytracelight/cloudflare';

// `rpcTracePropagationBindings` is deliberately absent, the Vite plugin derives `COUNTER` on its own.
export default defineCloudflareOptions((env: { MYTRACELIGHT_DSN: string }) => ({
  dsn: env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1.0,
}));
