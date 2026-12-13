import * as MyTraceLight from '@mytracelight/browser';

window._triggerError = function (errorCount) {
  MyTraceLight.captureException(new Error(`This is error #${errorCount}`));
};
