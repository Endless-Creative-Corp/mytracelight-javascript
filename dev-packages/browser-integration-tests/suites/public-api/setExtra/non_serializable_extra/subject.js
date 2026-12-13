const el = document.querySelector('body');

MyTraceLight.setExtra('non_serializable', el);

MyTraceLight.captureMessage('non_serializable');
