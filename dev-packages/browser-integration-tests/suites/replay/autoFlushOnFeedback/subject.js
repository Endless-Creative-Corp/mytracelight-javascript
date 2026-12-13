import * as MyTraceLight from '@mytracelight/browser';

document.getElementById('open').addEventListener('click', () => {
  MyTraceLight.getClient().emit('openFeedbackWidget');
});

document.getElementById('send').addEventListener('click', () => {
  MyTraceLight.getClient().emit('beforeSendFeedback');
});
