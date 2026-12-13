import * as MyTraceLight from '@mytracelight/aws-serverless';

MyTraceLight.init({
  dsn: process.env.MYTRACELIGHT_DSN,
  debug: true,
  integrations: [MyTraceLight.serveTunnelIntegration()],
});
