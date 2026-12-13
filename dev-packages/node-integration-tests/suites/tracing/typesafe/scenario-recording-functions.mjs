import { tracingChannel } from 'node:diagnostics_channel';
import * as MyTraceLight from '@mytracelight/node';
import { noul, TypeSafeClient } from '@typesafe-ai/sdk';
import express from 'express';

const app = express();
app.post('/v1/systemone', (_req, res) => res.json({ answers: { authIssue: { type: 'noul', noul: 0.98 } } }));
const server = app.listen(0, async () => {
  const client = new TypeSafeClient({
    apiKey: 'mock-api-key',
    baseURL: `http://localhost:${server.address().port}`,
    retry: { maxRetries: 0 },
  });

  function decide(model) {
    MyTraceLight.getCurrentScope().setTag('privacy', model);
    const pending = client.systemOne({
      state: 'I cannot log in.',
      questions: { authIssue: noul('Login problem?') },
      model,
    });
    MyTraceLight.getCurrentScope().setTag('privacy', 'public');
    return pending;
  }

  const systemOneChannel = tracingChannel('orchestrion:@typesafe-ai/sdk:system-one');
  while (systemOneChannel.hasSubscribers === false) {
    await new Promise(resolve => setTimeout(resolve, 1));
  }

  await MyTraceLight.startSpan({ op: 'function', name: 'main' }, async () => {
    await MyTraceLight.withScope(() => decide('public'));
    await MyTraceLight.withScope(() => decide('private'));
  });
  server.close();
});
