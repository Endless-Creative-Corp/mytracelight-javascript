const btnStartSpan = document.getElementById('btnStartSpan');
const btnUpdateName = document.getElementById('btnUpdateName');
const btnMakeRequest = document.getElementById('btnMakeRequest');
const btnCaptureError = document.getElementById('btnCaptureError');
const btnEndSpan = document.getElementById('btnEndSpan');

btnStartSpan.addEventListener('click', () => {
  MyTraceLight.startSpanManual(
    { name: 'test-root-span', attributes: { ['mytracelight.segment.name.source']: 'url' } },
    async span => {
      window.__traceId = span.spanContext().traceId;
      await new Promise(resolve => {
        btnEndSpan.addEventListener('click', resolve);
      });
      span.end();
    },
  );
});

let updateCnt = 0;
btnUpdateName.addEventListener('click', () => {
  const span = MyTraceLight.getActiveSpan();
  const rootSpan = MyTraceLight.getRootSpan(span);
  rootSpan.updateName(`updated-root-span-${++updateCnt}`);
  rootSpan.setAttribute('mytracelight.segment.name.source', 'route');
});

btnMakeRequest.addEventListener('click', () => {
  fetch('https://mytracelight-test-site.example/api');
});

let errorCnt = 0;
btnCaptureError.addEventListener('click', () => {
  // Each error has its own message, because the Dedupe integration drops an error that is equal to the previous one.
  MyTraceLight.captureException(new Error(`test-error-${++errorCnt}`));
});
