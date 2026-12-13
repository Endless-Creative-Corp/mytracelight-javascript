import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport, startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  // Each request captures the same error, which Dedupe would drop after the first request.
  integrations: integrations => integrations.filter(integration => integration.name !== 'Dedupe'),
});

import express from 'express';

const app = express();

app.get('/test', (_req, res) => {
  MyTraceLight.captureException(new Error('test error'));
  const traceId = MyTraceLight.getCurrentScope().getPropagationContext().traceId;
  res.json({ traceId });
});

startExpressServerAndSendPortToRunner(app);
