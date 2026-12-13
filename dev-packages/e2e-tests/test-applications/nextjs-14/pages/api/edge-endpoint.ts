import { getDefaultIsolationScope } from '@mytracelight/core';
import * as MyTraceLight from '@mytracelight/nextjs';

export const config = {
  runtime: 'edge',
};

export default async function handler() {
  MyTraceLight.setTag('my-isolated-tag', true);
  MyTraceLight.setTag('my-global-scope-isolated-tag', getDefaultIsolationScope().getScopeData().tags['my-isolated-tag']); // We set this tag to be able to assert that the previously set tag has not leaked into the global isolation scope

  return new Response(
    JSON.stringify({
      name: 'Jim Halpert',
    }),
    {
      status: 200,
      headers: {
        'content-type': 'application/json',
      },
    },
  );
}
