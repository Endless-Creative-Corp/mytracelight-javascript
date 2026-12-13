import * as MyTraceLight from '@mytracelight/node';

// `firebaseIntegration()` is the channel-based (orchestrion diagnostics-channel) integration by
// default. This file is imported before `app.ts` imports `firebase/firestore/lite`, so the
// channel-injection hooks are installed before firestore loads.
MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [MyTraceLight.firebaseIntegration()],
  defaultIntegrations: false,
  tunnel: `http://localhost:3031/`, // proxy server
});
