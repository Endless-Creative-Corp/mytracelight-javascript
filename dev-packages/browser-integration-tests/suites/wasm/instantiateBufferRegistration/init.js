import * as MyTraceLight from '@mytracelight/browser';
import { wasmIntegration } from '@mytracelight/wasm';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [wasmIntegration()],
  beforeSend: event => {
    window.events.push(event);
    return null;
  },
});
window.events = [];
