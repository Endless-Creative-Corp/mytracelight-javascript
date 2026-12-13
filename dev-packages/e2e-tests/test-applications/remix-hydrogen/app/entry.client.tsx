import { RemixBrowser, useLocation, useMatches } from '@remix-run/react';
import * as MyTraceLight from '@mytracelight/remix/cloudflare';
import { StrictMode, startTransition } from 'react';
import { useEffect } from 'react';
import { hydrateRoot } from 'react-dom/client';

MyTraceLight.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  // Could not find a working way to set the DSN in the browser side from the environment variables
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      useEffect,
      useLocation,
      useMatches,
    }),
  ],

  tracesSampleRate: 1.0,
  tunnel: 'http://localhost:3031/', // proxy server
});

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <RemixBrowser />
    </StrictMode>,
  );
});
