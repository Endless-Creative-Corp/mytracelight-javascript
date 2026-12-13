import { defineCloudflareOptions, httpServerIntegration } from '@mytracelight/cloudflare';

export default defineCloudflareOptions((env: { MYTRACELIGHT_DSN: string }) => ({
  dsn: env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1.0,
  traceLifecycle: 'static',
  integrations: [
    httpServerIntegration({
      ignoreIncomingRequests: urlPath => urlPath.startsWith('/health'),
      onSpanCreated: (span, request) => {
        span.setAttribute('test.on_span_created', new URL(request.url).pathname);
      },
      onSpanEnd: (span, _request, response) => {
        span.setAttribute('test.on_span_end', response.status);
      },
    }),
  ],
}));
