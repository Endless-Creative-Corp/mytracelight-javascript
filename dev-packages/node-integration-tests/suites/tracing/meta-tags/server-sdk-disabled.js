const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const MyTraceLight = require('@mytracelight/node');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  enabled: false,
});

// express must be required after MyTraceLight is initialized
const express = require('express');
const { startExpressServerAndSendPortToRunner } = require('@mytracelight-internal/node-integration-tests');

const app = express();

app.get('/test', (_req, res) => {
  res.send({
    response: `
    <html>
      <head>
        ${MyTraceLight.getTraceMetaTags()}
      </head>
      <body>
        Hi :)
      </body>
    </html>
    `,
  });
});

startExpressServerAndSendPortToRunner(app);
