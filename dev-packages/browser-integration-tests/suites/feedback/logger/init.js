import * as MyTraceLight from '@mytracelight/browser';
// Import this separately so that generatePlugin can handle it for CDN scenarios
import { feedbackIntegration } from '@mytracelight/browser';

const feedback = feedbackIntegration({
  autoInject: false,
});

window.MyTraceLight = MyTraceLight;
window.feedback = feedback;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  debug: true,
  integrations: [feedback],
});

// This should log an error!
feedback.attachTo('#does-not-exist');
