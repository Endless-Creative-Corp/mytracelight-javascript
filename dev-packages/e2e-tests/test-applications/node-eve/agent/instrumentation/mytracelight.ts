import * as MyTraceLight from '@mytracelight/node';
import { defineInstrumentation } from 'eve/instrumentation';

export default defineInstrumentation(
  MyTraceLight.eveInstrumentation({
    environment: 'qa',
    dsn: process.env.E2E_TEST_DSN,
    tunnel: 'http://localhost:3031/', // proxy server
    tracesSampleRate: 1.0,
    ...(process.env.MYTRACELIGHT_GENAI_CONTENT === 'off'
      ? { dataCollection: { genAI: { inputs: false, outputs: false } } }
      : {}),
  }),
);
