/* eslint-disable no-unused-vars */
import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';
import { waitForLocalVariables } from './wait-for-local-variables.js';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  includeLocalVariables: true,
  transport: loggingTransport,
});

class Some {
  async two(name) {
    return new Promise((_, reject) => {
      reject(new Error('Enough!'));
    });
  }
}

async function one(name) {
  const arr = [1, '2', null];
  const obj = {
    name,
    num: 5,
    functionsShouldNotBeIncluded: () => {},
    functionsShouldNotBeIncluded2() {},
  };
  const bool = false;
  const num = 0;
  const str = '';
  const something = undefined;
  const somethingElse = null;

  const ty = new Some();

  await ty.two(name);
}

await waitForLocalVariables();

try {
  await one('some name');
} catch (e) {
  MyTraceLight.captureException(e);
}
