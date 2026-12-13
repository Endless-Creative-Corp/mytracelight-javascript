const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const MyTraceLight = require('@mytracelight/node');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  // disable attaching headers to /test/* endpoints
  tracePropagationTargets: [/^(?!.*test).*$/],
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

// express must be required after MyTraceLight is initialized
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { startExpressServerAndSendPortToRunner } = require('@mytracelight-internal/node-integration-tests');

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.text());
app.use(bodyParser.raw());

app.get('/test', (req, res) => {
  res.send({ headers: req.headers });
});

startExpressServerAndSendPortToRunner(app);
