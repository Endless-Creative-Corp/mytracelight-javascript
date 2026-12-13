import * as MyTraceLight from '@mytracelight/react-router';

MyTraceLight.init({
  dsn: 'http://public@localhost:3031/1337',
  // A second DSN makes the server serve more than one tunnel path.
  integrations: [MyTraceLight.serveTunnelIntegration({ allowedDsns: ['http://other@localhost:3031/1338'] })],
  tracesSampleRate: 1,
});
