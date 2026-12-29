import { createContextKey } from '@opentelemetry/api';

export const MYTRACELIGHT_TRACE_HEADER = 'mytracelight-trace';
export const MYTRACELIGHT_BAGGAGE_HEADER = 'baggage';

export const MYTRACELIGHT_TRACE_STATE_DSC = 'mytracelight.dsc';
export const MYTRACELIGHT_TRACE_STATE_SAMPLED_NOT_RECORDING = 'mytracelight.sampled_not_recording';

export const MYTRACELIGHT_SCOPES_CONTEXT_KEY = /* @__PURE__ */ createContextKey('mytracelight_scopes');

export const MYTRACELIGHT_FORK_ISOLATION_SCOPE_CONTEXT_KEY = /* @__PURE__ */ createContextKey(
  'mytracelight_fork_isolation_scope',
);

export const MYTRACELIGHT_FORK_SET_SCOPE_CONTEXT_KEY = /* @__PURE__ */ createContextKey('mytracelight_fork_set_scope');

export const MYTRACELIGHT_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY = /* @__PURE__ */ createContextKey(
  'mytracelight_fork_set_isolation_scope',
);
