import { startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import * as MyTraceLight from '@mytracelight/node';
import express from 'express';

const app = express();

app.get('/test', (_req, res) => {
  MyTraceLight.startSpan({ name: 'child-span' }, () => {
    // noop
  });
  res.send({ response: 'ok' });
});

startExpressServerAndSendPortToRunner(app);
