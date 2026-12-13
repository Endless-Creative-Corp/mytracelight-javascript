import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window.Replay = MyTraceLight.replayIntegration({
  flushMinDelay: 5000,
  flushMaxDelay: 5000,
  minReplayDuration: 0,
  useCompression: false,
});

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 0,
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,

  integrations: [window.Replay],
});
