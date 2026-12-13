/* eslint-disable no-unused-vars */
const MyTraceLight = require('@mytracelight/node');
const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const { waitForLocalVariables } = require('./wait-for-local-variables');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  includeLocalVariables: true,
  dataCollection: { stackFrameVariables: { deny: ['secretVar'] } },
  transport: loggingTransport,
});

process.on('uncaughtException', () => {
  // do nothing - this will prevent the Error below from closing this process
});

function one(name) {
  const keepVar = 'keep me';
  const secretVar = 'filter me';

  throw new Error('Enough!');
}

void waitForLocalVariables().then(() => {
  // Thrown from a timer so it stays an uncaught exception instead of an unhandled rejection
  setTimeout(() => {
    one('some name');
  });
});
