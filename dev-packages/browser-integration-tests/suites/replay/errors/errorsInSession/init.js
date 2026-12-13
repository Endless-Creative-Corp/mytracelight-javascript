import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window.Replay = MyTraceLight.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,
});

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1,
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,
  beforeSend(event, hint) {
    if (hint.originalException.message.includes('[drop]')) {
      return null;
    }
    return event;
  },
  integrations: [window.Replay],
});
