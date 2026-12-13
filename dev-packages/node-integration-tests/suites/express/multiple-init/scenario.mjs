import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport, startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import express from 'express';

const app = express();

// Store this so we can update the client later
const initialCurrentScope = MyTraceLight.getCurrentScope();

MyTraceLight.setTag('global', 'tag');

app.get('/test/no-init', (_req, res) => {
  MyTraceLight.addBreadcrumb({ message: 'no init breadcrumb' });
  MyTraceLight.setTag('no-init', 'tag');

  res.send({});
});

app.get('/test/init', (_req, res) => {
  // Call init again, but with DSN
  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    release: '1.0',
    transport: loggingTransport,
  });
  // Set this on initial scope, to ensure it can be inherited
  initialCurrentScope.setClient(MyTraceLight.getClient());

  MyTraceLight.addBreadcrumb({ message: 'init breadcrumb' });
  MyTraceLight.setTag('init', 'tag');

  res.send({});
});

app.get('/test/error/:id', (req, res) => {
  const id = req.params.id;
  MyTraceLight.addBreadcrumb({ message: `error breadcrumb ${id}` });
  MyTraceLight.setTag('error', id);

  MyTraceLight.captureException(new Error(`This is an exception ${id}`));

  setTimeout(() => {
    // We flush to ensure we are sending exceptions in a certain order
    MyTraceLight.flush(1000).then(
      () => {
        // We send this so we can wait for this, to know the test is ended & server can be closed
        if (id === '3') {
          MyTraceLight.captureException(new Error('Final exception was captured'));
        }
        res.send({});
      },
      () => {
        res.send({});
      },
    );
  }, 1);
});

startExpressServerAndSendPortToRunner(app);
