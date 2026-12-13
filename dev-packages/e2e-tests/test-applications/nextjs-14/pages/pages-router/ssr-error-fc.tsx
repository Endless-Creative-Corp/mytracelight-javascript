import { getDefaultIsolationScope } from '@mytracelight/core';
import * as MyTraceLight from '@mytracelight/nextjs';

export default function Page() {
  MyTraceLight.setTag('my-isolated-tag', true);
  MyTraceLight.setTag('my-global-scope-isolated-tag', getDefaultIsolationScope().getScopeData().tags['my-isolated-tag']); // We set this tag to be able to assert that the previously set tag has not leaked into the global isolation scope

  throw new Error('Pages SSR Error FC');
  return <div>Hello world!</div>;
}

export function getServerSideProps() {
  return {
    props: {
      foo: 'bar',
    },
  };
}
