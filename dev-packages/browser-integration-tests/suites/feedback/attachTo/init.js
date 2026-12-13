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
  integrations: [feedback],
});

feedback.attachTo('#custom-feedback-button');
