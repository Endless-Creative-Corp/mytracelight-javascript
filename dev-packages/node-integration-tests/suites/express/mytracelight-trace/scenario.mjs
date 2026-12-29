import * as MyTraceLight from '@mytracelight/node';
import { startExpressServerAndSendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import cors from 'cors';
import express from 'express';
import http from 'http';

const app = express();

// Set globally so we can assert user data is not leaked into propagated baggage.
MyTraceLight.setUser({ id: 'user123' });

app.use(cors());

// Plain outgoing request — used to assert propagated `mytracelight-trace`/`baggage` headers.
app.get('/test/express', (_req, res) => {
  const headers = http.get('http://somewhere.not.mytracelight/').getHeaders();
  res.send({ test_data: headers });
});

// Replaces the dynamic trace id in the outgoing baggage with a stable placeholder
// so the propagated baggage can be asserted deterministically.
app.get('/test/express-replace-trace-id', (_req, res) => {
  const span = MyTraceLight.getActiveSpan();
  const traceId = span?.spanContext().traceId;
  const headers = http.get('http://somewhere.not.mytracelight/').getHeaders();
  if (traceId) {
    headers['baggage'] = headers['baggage'].replace(traceId, '__MYTRACELIGHT_TRACE_ID__');
  }
  res.send({ test_data: headers });
});

// Sets a third-party baggage header on the outgoing request, which the SDK should
// merge with the MyTraceLight DSC entries.
app.get('/test/express-third-party-baggage', (_req, res) => {
  const headers = http
    .get({ hostname: 'somewhere.not.mytracelight', headers: { baggage: 'other=vendor,foo=bar,third=party' } })
    .getHeaders();
  res.send({ test_data: headers });
});

// Sets a third-party baggage header that also contains mytracelight-* entries, which the
// SDK should ignore/overwrite with the actual DSC.
app.get('/test/express-third-party-baggage-with-mytracelight', (_req, res) => {
  const headers = http
    .get({
      hostname: 'somewhere.not.mytracelight',
      headers: {
        baggage:
          'other=vendor,foo=bar,third=party,mytracelight-release=9.9.9,mytracelight-environment=staging,mytracelight-sample_rate=0.54,last=item',
      },
    })
    .getHeaders();
  res.send({ test_data: headers });
});

// Forwards the incoming baggage header to the outgoing request, to assert that
// property values with `=` signs are preserved during parsing & re-serialization.
app.get('/test/express-property-values', (req, res) => {
  const incomingBaggage = req.headers.baggage;
  const headers = http
    .get({ hostname: 'somewhere.not.mytracelight', headers: { baggage: incomingBaggage } })
    .getHeaders();
  res.send({ test_data: headers });
});

startExpressServerAndSendPortToRunner(app);
