import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport, startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import express from 'express';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

const app = express();

app.get('/test/success', (req, res) => {
  res.send({ response: 'response 3' });
});

startExpressServerAndSendPortToRunner(app);
