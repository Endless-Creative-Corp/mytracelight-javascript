import * as MyTraceLight from '@mytracelight/node';
import * as http from 'http';

// Another SDK in this process (e.g. the Next.js Edge Runtime SDK) sends to MyTraceLight without suppressing our tracing
const mytracelightUrl = `${process.env.SERVER_URL}/api/1337/envelope/?mytracelight_version=7&mytracelight_key=public&mytracelight_client=other`;

MyTraceLight.startSpan({ name: 'test_span' }, async () => {
  await makeHttpRequest(mytracelightUrl);
  await makeHttpRequest(`${process.env.SERVER_URL}/api/v0`);
});

function makeHttpRequest(url) {
  return new Promise(resolve => {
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
