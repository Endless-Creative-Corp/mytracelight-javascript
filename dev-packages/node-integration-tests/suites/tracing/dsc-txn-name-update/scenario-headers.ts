import { MYTRACELIGHT_SEGMENT_NAME_SOURCE } from '@mytracelight/conventions/attributes';
import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

import * as http from 'http';

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.startSpan(
  { name: 'initial-name', attributes: { [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url' } },
  async span => {
    await makeHttpRequest(`${process.env.SERVER_URL}/api/v0`);

    span.updateName('updated-name-1');
    span.setAttribute(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'route');

    await makeHttpRequest(`${process.env.SERVER_URL}/api/v1`);

    span.updateName('updated-name-2');
    span.setAttribute(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'custom');
    await makeHttpRequest(`${process.env.SERVER_URL}/api/v2`);

    span.end();
  },
);

function makeHttpRequest(url: string): Promise<void> {
  return new Promise<void>(resolve => {
    http
      .request(url, httpRes => {
        httpRes.on('data', () => {
          // we don't care about data
        });
        httpRes.on('end', () => {
          resolve();
        });
      })
      .end();
  });
}
