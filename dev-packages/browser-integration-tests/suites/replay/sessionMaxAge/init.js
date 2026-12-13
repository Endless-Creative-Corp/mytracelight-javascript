import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window.Replay = MyTraceLight.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,
  maxReplayDuration: 4000,
});

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 0,
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,

  integrations: [window.Replay],
});

window.Replay._replay.timeouts = {
  sessionIdlePause: 300000, // default: 5min
  sessionIdleExpire: 900000, // default: 15min
};
