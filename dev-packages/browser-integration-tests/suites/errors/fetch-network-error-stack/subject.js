window.fetchAndCapture = async () => {
  try {
    await fetch('http://mytracelight-test-external.io/does-not-exist');
  } catch (error) {
    window.fetchErrorHasStack = error.stack !== undefined;
    MyTraceLight.captureException(error);
  }
};
