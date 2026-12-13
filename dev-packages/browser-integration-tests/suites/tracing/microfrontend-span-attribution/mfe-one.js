import * as MyTraceLight from '@mytracelight/browser';

export function mount() {
  MyTraceLight.withScope(scope => {
    scope.setTag('mfe.name', 'mfe-one');
    fetch('http://mytracelight-test-site.example/api/todos/2');
  });
}
