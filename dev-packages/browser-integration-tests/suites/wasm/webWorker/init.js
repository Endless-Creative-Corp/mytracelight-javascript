import * as MyTraceLight from '@mytracelight/browser';
import { wasmIntegration } from '@mytracelight/wasm';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [wasmIntegration({ applicationKey: 'wasm-worker-app' })],
});

const worker = new Worker('/worker.js');

MyTraceLight.addIntegration(MyTraceLight.webWorkerIntegration({ worker }));

window.wasmWorker = worker;
