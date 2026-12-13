import * as MyTraceLight from '@mytracelight/react';
// The `@mytracelight/react/react-router` entry pulls the required router hooks from `react-router` itself, so
// `reactRouterBrowserTracingIntegration()` needs no arguments. On React Router v7 and v8 everything
// (`BrowserRouter`, `Link`, `Routes`, `Route`) is exported from `react-router`.
import { reactRouterBrowserTracingIntegration } from '@mytracelight/react/react-router';
import * as React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route } from 'react-router';
// Importing this evaluates `mytracelight-routes.tsx` (which calls `wrapReactRouterRouting`) BEFORE the
// `MyTraceLight.init()` call below runs - i.e. the routes are wrapped before MyTraceLight is initialized.
import { MyTraceLightRoutes } from './mytracelight-routes';
import Index from './pages/Index';
import Products from './pages/Products';
import User from './pages/User';

MyTraceLight.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: import.meta.env.PUBLIC_E2E_TEST_DSN,
  integrations: [reactRouterBrowserTracingIntegration()],
  tracesSampleRate: 1.0,
  release: 'e2e-test',
  tunnel: 'http://localhost:3031',
});

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(
  <BrowserRouter>
    <MyTraceLightRoutes>
      <Route path="/" element={<Index />} />
      <Route path="/user/:id" element={<User />} />
      <Route path="/products" element={<Products />} />
    </MyTraceLightRoutes>
  </BrowserRouter>,
);
