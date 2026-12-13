import * as MyTraceLight from '@mytracelight/node';
import { startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import express from 'express';

const app = express();

MyTraceLight.setAttribute('global', 'attribute');

app.get('/test/isolationScope', (_req, res) => {
  MyTraceLight.setAttribute('isolation-scope', 'attribute');
  MyTraceLight.setUser({ id: 'user-1' });

  res.send({});
});

startExpressServerAndSendPortToRunner(app);
