const MyTraceLight = require('@mytracelight/node');
const { startExpressServerAndSendPortToRunner } = require('@mytracelight-internal/node-integration-tests');
const express = require('express');

const app = express();

app.get('/test', async (_req, res) => {
  MyTraceLight.captureException(new Error('test error'));
  // calling MyTraceLight.flush() here to ensure that the order in which we send root spans and errors
  // is guaranteed to be 1. error, 2. root span (repeated 3x in test)
  await MyTraceLight.flush();
  res.json({ success: true });
});

startExpressServerAndSendPortToRunner(app);
