import { defineCloudflareOptions } from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default defineCloudflareOptions((env: Env) => ({
  dsn: env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1.0,
  dataCollection: { genAI: { inputs: true, outputs: true } },
}));
