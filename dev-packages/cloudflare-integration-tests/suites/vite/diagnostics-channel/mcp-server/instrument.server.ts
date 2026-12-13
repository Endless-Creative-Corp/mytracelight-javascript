import * as MyTraceLight from '@mytracelight/cloudflare';
import { mcpFeedbackIntegration } from '@mytracelight/mcp';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.defineCloudflareOptions((env: Env) => ({
  dsn: env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1,
  integrations: [mcpFeedbackIntegration()],
}));
