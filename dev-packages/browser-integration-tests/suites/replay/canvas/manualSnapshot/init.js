import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window.Replay = MyTraceLight.replayIntegration({
  flushMinDelay: 50,
  flushMaxDelay: 50,
  minReplayDuration: 0,
});

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 0,
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,

  integrations: [window.Replay, MyTraceLight.replayCanvasIntegration({ enableManualSnapshot: true })],
});
