'use client';

import * as MyTraceLight from '@mytracelight/nextjs';

export default function ComponentAnnotationTestPage() {
  return (
    <div>
      <button
        id="annotated-btn"
        onClick={() => {
          MyTraceLight.captureException(new Error('component-annotation-test'));
        }}
      >
        Click Me
      </button>
    </div>
  );
}
