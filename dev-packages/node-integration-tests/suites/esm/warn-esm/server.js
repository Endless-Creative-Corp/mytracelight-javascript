const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const MyTraceLight = require('@mytracelight/node');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

const { startExpressServerAndSendPortToRunner } = require('@mytracelight-internal/node-integration-tests');
const express = require('express');

const app = express();

app.get('/test/success', (req, res) => {
  res.send({ response: 'response 3' });
});

startExpressServerAndSendPortToRunner(app);
