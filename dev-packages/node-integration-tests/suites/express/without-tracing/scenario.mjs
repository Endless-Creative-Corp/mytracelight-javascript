import * as MyTraceLight from '@mytracelight/node';
import { startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import bodyParser from 'body-parser';
import express from 'express';

const app = express();

app.use(bodyParser.json());
app.use(bodyParser.text());
app.use(bodyParser.raw());

MyTraceLight.setTag('global', 'tag');

app.get('/test/isolationScope/:id', (req, res) => {
  const id = req.params.id;
  MyTraceLight.setTag('isolation-scope', 'tag');
  MyTraceLight.setTag(`isolation-scope-${id}`, id);

  MyTraceLight.captureException(new Error('This is an exception'));

  res.send({});
});

app.post('/test-post', function (req, res) {
  MyTraceLight.captureException(new Error('This is an exception'));

  res.send({ status: 'ok', body: req.body });
});

startExpressServerAndSendPortToRunner(app);
