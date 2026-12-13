import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';
import { readFileSync } from 'fs';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  transport: loggingTransport,
});

readFileSync('non-existent-file.txt');
