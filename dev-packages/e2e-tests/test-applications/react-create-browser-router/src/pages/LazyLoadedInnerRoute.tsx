import * as MyTraceLight from '@mytracelight/react';
import * as React from 'react';
import { Route, Routes } from 'react-router-dom';

const MyTraceLightRoutes = MyTraceLight.withMyTraceLightReactRouterV6Routing(Routes);

const InnerRoute = () => (
  <MyTraceLightRoutes>
    <Route path=":innerId" element={<p id="content">I am a lazy loaded user</p>} />
  </MyTraceLightRoutes>
);

export default InnerRoute;
