import * as MyTraceLight from '@mytracelight/remix';
import { useEffect, useState } from 'react';

export default function RouteProvider() {
  const [route, setRoute] = useState<string>();

  useEffect(() => {
    setRoute(MyTraceLight.resolveCurrentRoute() ?? 'unresolved');
  }, []);

  return <div id="resolved-route">{route}</div>;
}
