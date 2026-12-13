import * as MyTraceLight from '@mytracelight/aws-serverless';

MyTraceLight.init({
  dsn: process.env.MYTRACELIGHT_DSN,
  debug: true,
  // Served on an API Gateway stage named `prod`, where the browser posts to `/prod/<path>`.
  integrations: [MyTraceLight.serveTunnelIntegration({ basePath: '/prod' })],
});
