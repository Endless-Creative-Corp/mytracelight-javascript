const { loggingTransport, startExpressServerAndSendPortToRunner } = require('@mytracelight-internal/node-integration-tests');
const MyTraceLight = require('@mytracelight/node');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  transport: loggingTransport,
});

// express must be required after MyTraceLight is initialized
const express = require('express');

const app = express();

app.get('/test', (_req, res) => {
  MyTraceLight.withScope(scope => {
    scope.setContext('traceData', {
      ...MyTraceLight.getTraceData(),
      metaTags: MyTraceLight.getTraceMetaTags(),
    });
    MyTraceLight.captureException(new Error('test error 2'));
  });
  res.status(200).send();
});

startExpressServerAndSendPortToRunner(app);
