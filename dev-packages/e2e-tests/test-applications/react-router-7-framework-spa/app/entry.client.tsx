import * as MyTraceLight from '@mytracelight/react-router';
import { StrictMode, startTransition } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { HydratedRouter } from 'react-router/dom';

MyTraceLight.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  // todo: get this from env
  dsn: 'https://username@domain/123',
  integrations: [MyTraceLight.reactRouterTracingIntegration()],
  tracesSampleRate: 1.0,
  tunnel: `http://localhost:3031/`,
  tracePropagationTargets: [/^\//],
});

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter onError={MyTraceLight.mytracelightOnError} />
    </StrictMode>,
  );
});
