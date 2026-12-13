import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';
import { spawn } from 'child_process';
import { join } from 'path';
import { Worker } from 'worker_threads';

const __dirname = new URL('.', import.meta.url).pathname;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  integrations: [MyTraceLight.childProcessIntegration(), MyTraceLight.workerThreadsIntegration()],
  transport: loggingTransport,
});

(async () => {
  await new Promise(resolve => {
    const child = spawn('sleep', ['a']);
    child.on('error', resolve);
    child.on('exit', resolve);
  });

  await new Promise(resolve => {
    const worker = new Worker(join(__dirname, 'worker.mjs'));
    worker.on('error', resolve);
    worker.on('exit', resolve);
  });

  throw new Error('This is a test error');
})();
