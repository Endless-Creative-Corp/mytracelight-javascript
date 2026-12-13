import * as MyTraceLight from '@mytracelight/node';
import { startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import express from 'express';

const app = express();
let releaseFirst;
const secondRequestStarted = new Promise(resolve => {
  releaseFirst = resolve;
});

app.get('/:request', async (req, res) => {
  if (req.params.request === 'first') {
    process.stdout.write('FIRST_STARTED\n');
    await secondRequestStarted;
  } else {
    releaseFirst();
  }

  MyTraceLight.captureException(new Error(req.params.request));
  MyTraceLight.logger.info('Request handled');
  MyTraceLight.metrics.count('request_count', 1);
  res.send({ ok: true });
  setImmediate(() => {
    void MyTraceLight.flush();
  });
});

startExpressServerAndSendPortToRunner(app);
