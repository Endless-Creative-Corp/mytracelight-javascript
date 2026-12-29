// This worker manually replicates what MyTraceLight.registerWebWorker() does
// (In real code with a bundler, you'd import and call MyTraceLight.registerWebWorker({ self }))

self._mytracelightDebugIds = {
  'Error at http://mytracelight-test.io/worker.js': 'worker-debug-id-789',
};

// Send debug IDs
self.postMessage({
  _mytracelightMessage: true,
  _mytracelightDebugIds: self._mytracelightDebugIds,
});

// Set up unhandledrejection handler (same as registerWebWorker)
self.addEventListener('unhandledrejection', event => {
  self.postMessage({
    _mytracelightMessage: true,
    _mytracelightWorkerError: {
      reason: event.reason,
      filename: self.location.href,
    },
  });
});

self.addEventListener('message', event => {
  if (event.data.type === 'throw-error') {
    throw new Error('Worker error for testing');
  }

  if (event.data.type === 'throw-rejection') {
    // Create an unhandled rejection
    Promise.reject(new Error('Worker unhandled rejection'));
  }
});
