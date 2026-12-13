import * as MyTraceLight from '@mytracelight/browser';
// Import this separately so that generatePlugin can handle it for CDN scenarios
import { feedbackIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: 1.0,
  integrations: [
    MyTraceLight.replayIntegration({
      flushMinDelay: 200,
      flushMaxDelay: 200,
      minReplayDuration: 0,
    }),
    feedbackIntegration(),
  ],
});
