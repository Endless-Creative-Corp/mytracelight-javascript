import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.defineCloudflareOptions((env: Env) => ({
  dsn: env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1,
}));
