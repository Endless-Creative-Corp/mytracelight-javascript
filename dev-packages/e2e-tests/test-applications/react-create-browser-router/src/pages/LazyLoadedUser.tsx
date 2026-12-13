import * as MyTraceLight from '@mytracelight/react';
import * as React from 'react';
import { Route, Routes } from 'react-router-dom';

const MyTraceLightRoutes = MyTraceLight.withMyTraceLightReactRouterV6Routing(Routes);
const InnerRoute = React.lazy(() => import('./LazyLoadedInnerRoute'));

const LazyLoadedUser = () => {
  return (
    <MyTraceLightRoutes>
      <Route
        path=":id/*"
        element={
          <React.Suspense fallback={<p>Loading...</p>}>
            <InnerRoute />
          </React.Suspense>
        }
      />
    </MyTraceLightRoutes>
  );
};

export default LazyLoadedUser;
