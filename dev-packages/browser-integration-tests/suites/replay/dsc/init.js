import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window.Replay = MyTraceLight.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,
  useCompression: false,
});

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration(), window.Replay],
  tracePropagationTargets: [/.*/],
  environment: 'production',
  tracesSampleRate: 1,
  // Needs manual start!
  replaysSessionSampleRate: 0.0,
  replaysOnErrorSampleRate: 0.0,
});
