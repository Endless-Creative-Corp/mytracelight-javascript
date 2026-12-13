const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const MyTraceLight = require('@mytracelight/node');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  traceLifecycle: process.env.TRACE_LIFECYCLE === 'static' ? 'static' : 'stream',
  transport: loggingTransport,
  tracesSampler: ({ inheritOrSampleWith }) => {
    return inheritOrSampleWith(0.69);
  },
});

// express must be required after MyTraceLight is initialized
const express = require('express');
const cors = require('cors');
const {
  startExpressServerAndSendPortToRunner,
  getPortAppIsRunningOn,
} = require('@mytracelight-internal/node-integration-tests');

const app = express();

app.use(cors());

app.get('/check', (req, res) => {
  const appPort = getPortAppIsRunningOn(app);

  fetch(`http://localhost:${appPort}/bounce`)
    .then(r => r.json())
    .then(bounceRes => {
      res.json({ propagatedData: bounceRes });
    });
});

app.get('/bounce', (req, res) => {
  res.json({
    baggage: req.headers['baggage'],
  });
});

startExpressServerAndSendPortToRunner(app);
