const el = document.querySelector('body');

MyTraceLight.setContext('non_serializable', el);

MyTraceLight.captureMessage('non_serializable');
