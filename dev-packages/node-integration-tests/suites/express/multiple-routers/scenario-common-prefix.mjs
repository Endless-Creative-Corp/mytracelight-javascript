import * as MyTraceLight from '@mytracelight/node';
import { startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import cors from 'cors';
import express from 'express';

const app = express();

app.use(cors());

const APIv1 = express.Router();

APIv1.get('/test', function (_req, res) {
  MyTraceLight.captureMessage('Custom Message');
  res.send('Success');
});

APIv1.get('/user/:userId', function (_req, res) {
  MyTraceLight.captureMessage('Custom Message');
  res.send('Success');
});

const root = express.Router();

app.use('/api', root);
app.use('/api/v1', APIv1);

startExpressServerAndSendPortToRunner(app);
