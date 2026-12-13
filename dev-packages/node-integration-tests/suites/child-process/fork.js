const MyTraceLight = require('@mytracelight/node');
const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const path = require('path');
const { fork } = require('child_process');

MyTraceLight.init({
  debug: true,
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

fork(path.join(__dirname, 'child.mjs'));

setTimeout(() => {
  throw new Error('Exiting main process');
}, 3000);
