import { useEffect } from 'react';
import * as MyTraceLight from '@mytracelight/remix';

export default function ManualTracing() {
  useEffect(() => {
    const span = MyTraceLight.startInactiveSpan({
      name: 'test_transaction_1',
      forceTransaction: true,
    });
    span.end();
  }, []);

  return <div />;
}
