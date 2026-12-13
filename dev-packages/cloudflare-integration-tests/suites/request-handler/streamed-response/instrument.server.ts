import { defineCloudflareOptions } from '@mytracelight/cloudflare';

export default defineCloudflareOptions((env: { MYTRACELIGHT_DSN: string }) => ({
  dsn: env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1.0,
  isStreamingResponse: response => (response.headers.get('content-type')?.startsWith('text/html') ? true : undefined),
}));
