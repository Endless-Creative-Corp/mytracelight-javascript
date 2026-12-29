import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport, startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';

export type TestAPIResponse = { test_data: { host: string; 'mytracelight-trace': string; baggage: string } };

MyTraceLight.init({
  dsn: 'https://public@public.ingest.mytracelight.my.id/1337',
  release: '1.0',
  environment: 'prod',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

import cors from 'cors';
import express from 'express';
import * as http from 'http';

const app = express();

app.use(cors());

app.get('/test/express', (_req, res) => {
  const headers = http
    .get({
      hostname: 'example.com',
    })
    .getHeaders();

  res.send({ test_data: headers });
});

startExpressServerAndSendPortToRunner(app);
