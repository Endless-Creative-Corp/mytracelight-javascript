import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.defineCloudflareOptions((env: Env) => ({
  dsn: env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1,
  // `dataCollection` records inputs by default. The integration options must win over it.
  integrations: [MyTraceLight.openAIIntegration({ recordInputs: false })],
}));
