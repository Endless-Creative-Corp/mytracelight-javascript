import * as MyTraceLight from '@mytracelight/aws-serverless';

MyTraceLight.init({
  // The test's ingest on this port answers 200 and then breaks off mid-body.
  dsn: process.env.MYTRACELIGHT_DSN.replace(':3031/', ':3033/'),
  debug: true,
  integrations: [MyTraceLight.serveTunnelIntegration()],
});
