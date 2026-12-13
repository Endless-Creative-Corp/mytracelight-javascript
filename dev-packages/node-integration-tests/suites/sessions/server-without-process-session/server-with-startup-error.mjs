import * as MyTraceLight from '@mytracelight/node';
import { startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import express from 'express';

MyTraceLight.captureException(new Error('Startup error'));
// Event processing is async; make sure the error has updated the process session before the first request.
await MyTraceLight.flush();

const app = express();

app.get('/test/success', (_req, res) => {
  res.send('Success!');
});

app.get('/test/error_handled', (_req, res) => {
  MyTraceLight.captureException(new Error('Request error'));
  res.send('Handled!');
});

startExpressServerAndSendPortToRunner(app);
