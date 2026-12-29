import * as MyTraceLight from '@mytracelight/node';
import { startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import bodyParser from 'body-parser';
import cors from 'cors';
import express from 'express';

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.text());
app.use(bodyParser.raw());

app.get('/test/:id/span-updateName', (_req, res) => {
  const span = MyTraceLight.getActiveSpan();
  const rootSpan = MyTraceLight.getRootSpan(span);
  rootSpan.updateName('new-name');
  res.send({ response: 'response 1' });
});

app.get('/test/:id/updateSpanName', (_req, res) => {
  const span = MyTraceLight.getActiveSpan();
  const rootSpan = MyTraceLight.getRootSpan(span);
  MyTraceLight.updateSpanName(rootSpan, 'new-name');
  res.send({ response: 'response 3' });
});

app.get('/test/:id/updateSpanNameAndSource', (_req, res) => {
  const span = MyTraceLight.getActiveSpan();
  const rootSpan = MyTraceLight.getRootSpan(span);
  MyTraceLight.updateSpanName(rootSpan, 'new-name');
  rootSpan.setAttribute('mytracelight.segment.name.source', 'component');
  res.send({ response: 'response 4' });
});

startExpressServerAndSendPortToRunner(app);
