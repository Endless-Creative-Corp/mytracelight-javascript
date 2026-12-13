import * as MyTraceLight from '@mytracelight/browser';

export function mount() {
  MyTraceLight.withScope(scope => {
    scope.setTag('mfe.name', 'mfe-header');
    fetch('http://mytracelight-test-site.example/api/todos/1');
  });
}
