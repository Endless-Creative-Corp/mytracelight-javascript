import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

// Replay should not actually work, but still not error out
window.Replay = new MyTraceLight.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,
});

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1,
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,
  integrations: [window.Replay],
});

// Ensure none of these break
window.Replay.start();
window.Replay.stop();
window.Replay.flush();
