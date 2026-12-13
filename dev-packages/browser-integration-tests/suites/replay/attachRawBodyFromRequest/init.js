import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window.Replay = MyTraceLight.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,

  networkDetailAllowUrls: ['http://mytracelight-test.io/foo'],
  networkCaptureBodies: true,
  attachRawBodyFromRequest: true,
});

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1,
  // We ensure to sample for errors, so by default nothing is sent
  replaysSessionSampleRate: 0.0,
  replaysOnErrorSampleRate: 1.0,

  integrations: [window.Replay],
});
