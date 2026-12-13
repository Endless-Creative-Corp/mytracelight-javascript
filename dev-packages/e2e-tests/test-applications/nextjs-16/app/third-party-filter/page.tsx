'use client';

import * as MyTraceLight from '@mytracelight/nextjs';

function throwFirstPartyError(): void {
  throw new Error('first-party-error');
}

export default function Page() {
  return (
    <>
      <button
        id="first-party-error-btn"
        onClick={() => {
          try {
            throwFirstPartyError();
          } catch (e) {
            MyTraceLight.captureException(e);
          }
        }}
      >
        Throw First Party Error
      </button>
      <button
        id="dependency-error-btn"
        onClick={async () => {
          const { createDependencyError } = await import('mytracelight-metadata-test-dependency');
          MyTraceLight.captureException(createDependencyError());
        }}
      >
        Capture Dependency Error
      </button>
      <button
        id="dependency-only-error-btn"
        onClick={async () => {
          const { createAsyncDependencyError } = await import('mytracelight-metadata-test-dependency');
          MyTraceLight.captureException(await createAsyncDependencyError());
        }}
      >
        Capture Dependency-Only Error
      </button>
    </>
  );
}
