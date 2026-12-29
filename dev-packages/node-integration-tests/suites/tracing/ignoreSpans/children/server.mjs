import express from 'express';
import cors from 'cors';
import * as MyTraceLight from '@mytracelight/node';
import { startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';

const app = express();

app.use(cors());

app.get('/test/express', (_req, res) => {
  MyTraceLight.startSpan(
    {
      name: 'custom-to-drop',
      op: 'custom',
    },
    () => {
      MyTraceLight.startSpan(
        {
          name: 'custom',
          op: 'custom',
        },
        () => {
          MyTraceLight.startSpan({ name: 'custom-grandchild', op: 'custom' }, () => {
            MyTraceLight.startSpan({ name: 'custom-to-drop-grand-grandchild', op: 'custom' }, () => {
              MyTraceLight.startSpan({ name: 'custom-grand-grand-grandchild', op: 'custom' }, () => {});
            });
          });
          MyTraceLight.startSpan({ name: 'custom-grandchild-2', op: 'custom' }, () => {});
        },
      );
    },
  );

  MyTraceLight.startSpan({ name: 'name-passes-but-op-not-span-1', op: 'ignored-op' }, () => {});
  MyTraceLight.startSpan(
    // mytracelight.op attribute has precedence over top op argument
    { name: 'name-passes-but-op-not-span-2', op: 'keep', attributes: { 'mytracelight.op': 'ignored-op' } },
    () => {},
  );
  res.send({ response: 'response 1' });

  setTimeout(() => {
    // flush to avoid waiting for the span buffer timeout to send spans
    // but defer it to the next tick to let the SDK finish the http.server span first.
    MyTraceLight.flush();
  });
});

startExpressServerAndSendPortToRunner(app);
