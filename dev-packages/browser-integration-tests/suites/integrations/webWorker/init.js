import * as MyTraceLight from '@mytracelight/browser';

// Initialize MyTraceLight with webWorker integration
MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});

const worker = new Worker('/worker.js');

MyTraceLight.addIntegration(MyTraceLight.webWorkerIntegration({ worker }));

const btnError = document.getElementById('errWorker');
const btnRejection = document.getElementById('rejectionWorker');

btnError.addEventListener('click', () => {
  worker.postMessage({
    type: 'throw-error',
  });
});

btnRejection.addEventListener('click', () => {
  worker.postMessage({
    type: 'throw-rejection',
  });
});
