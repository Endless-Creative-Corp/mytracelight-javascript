// store references to original, unwrapped built-ins in order to make assertions re: wrapped functions
import * as MyTraceLight from '@mytracelight/browser';

window.originalBuiltIns = {
  addEventListener: document.addEventListener,
};

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});
