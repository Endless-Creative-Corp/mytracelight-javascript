const TRACES = {
  sampled: {
    mytracelightTrace: '12345678901234567890123456789012-1234567890123456-1',
    baggage:
      'mytracelight-trace_id=12345678901234567890123456789012,mytracelight-sample_rate=1,mytracelight-sampled=true,mytracelight-public_key=public,mytracelight-sample_rand=0.42',
  },
  unsampled: {
    mytracelightTrace: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-1111111111111111-0',
    baggage: undefined,
  },
  // No trailing sampling flag -> deferred sampling decision.
  deferred: {
    mytracelightTrace: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb-2222222222222222',
    baggage: undefined,
  },
  noTrace: {
    mytracelightTrace: undefined,
    baggage: undefined,
  },
};

function continueAndRun(variant) {
  const { mytracelightTrace, baggage } = TRACES[variant];
  MyTraceLight.continueTrace({ mytracelightTrace, baggage }, () => {
    // Keep the span callback synchronous: the browser ACS is stack-based, so an `await` here would pop
    // the continued span/scope before `fetch` and `captureException` run. Firing `fetch` without
    // awaiting still attaches the propagation headers (they are read synchronously at call time).
    MyTraceLight.startSpan({ op: 'ui.interaction.click', name: `continued-${variant}` }, () => {
      fetch('http://mytracelight-test-site.example');
      MyTraceLight.captureException(new Error(`continued-${variant}-error`));
    });
  });
}

for (const variant of ['sampled', 'unsampled', 'deferred', 'noTrace']) {
  document.getElementById(variant).addEventListener('click', () => continueAndRun(variant));
}
