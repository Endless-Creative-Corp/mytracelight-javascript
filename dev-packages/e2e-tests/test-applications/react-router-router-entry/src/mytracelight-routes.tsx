import { wrapReactRouterRouting } from '@mytracelight/react/react-router';
import { Routes } from 'react-router';

// `wrapReactRouterRouting` runs here, at this module's evaluation time. Because `main.tsx` imports
// this module, that happens BEFORE `main.tsx` calls `MyTraceLight.init()`. This deliberately exercises the
// order-independence of the setup: wrapping the routes before MyTraceLight is initialized still instruments
// navigations once the app renders (the wrapper reads its config at render time, after init).
export const MyTraceLightRoutes = wrapReactRouterRouting(Routes);
