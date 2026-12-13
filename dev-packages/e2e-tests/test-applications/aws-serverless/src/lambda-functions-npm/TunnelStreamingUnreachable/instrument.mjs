import * as MyTraceLight from '@mytracelight/aws-serverless';

MyTraceLight.init({
  // Nothing listens on this port, so forwarding a tunnel request fails after the tunnel claimed it.
  dsn: process.env.MYTRACELIGHT_DSN.replace(':3031/', ':3032/'),
  debug: true,
  integrations: [MyTraceLight.serveTunnelIntegration()],
});
