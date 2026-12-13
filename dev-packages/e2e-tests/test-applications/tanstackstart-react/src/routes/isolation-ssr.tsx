import * as MyTraceLight from '@mytracelight/tanstackstart-react';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/isolation-ssr')({
  loader: () => {
    MyTraceLight.setTag('ssr-tag', 'from-ssr');
  },
  component: () => <div>Isolation SSR</div>,
});
