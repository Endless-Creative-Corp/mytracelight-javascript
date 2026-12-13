import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracePropagationTargets: ['http://mytracelight-test-site.example'],
  tracesSampleRate: 1,
  autoSessionTracking: false,
});

// Propagate MFE identity from current scope to span attributes.
// withScope() forks the current scope, so tags set on the fork are
// visible when fetch/XHR instrumentation creates spans synchronously.
const client = MyTraceLight.getClient();
client.on('spanStart', span => {
  const mfeName = MyTraceLight.getCurrentScope().getScopeData().tags['mfe.name'];
  if (mfeName) {
    span.setAttribute('mfe.name', mfeName);
  }
});
