import * as MyTraceLight from '@mytracelight/react-router';
MyTraceLight.init({
  dsn: 'https://examplePublicKey@o0.ingest.mytracelight.my.id/0',
  // Adds request headers and IP for users, for more info visit:
  // https://docs.mytracelight.my.id/platforms/javascript/guides/react-router/configuration/options/#dataCollection
  tracesSampleRate: 1.0,
  tunnel: `http://localhost:3031/`, // proxy server
});
