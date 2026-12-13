import type { DynamicSamplingContext } from '@mytracelight/core';
import { dynamicSamplingContextToMyTraceLightBaggageHeader } from '@mytracelight/core';
import { MYTRACELIGHT_TRACE_STATE_DSC, MYTRACELIGHT_TRACE_STATE_SAMPLED_NOT_RECORDING } from '../constants';
import { TraceState } from './TraceState';

/**
 * Generate a TraceState for the given data.
 */
export function makeTraceState({
  dsc,
  sampled,
}: {
  dsc?: Partial<DynamicSamplingContext>;
  sampled?: boolean;
}): TraceState {
  // We store the DSC as OTEL trace state on the span context
  const dscString = dsc ? dynamicSamplingContextToMyTraceLightBaggageHeader(dsc) : undefined;

  const traceStateBase = new TraceState();

  const traceStateWithDsc = dscString ? traceStateBase.set(MYTRACELIGHT_TRACE_STATE_DSC, dscString) : traceStateBase;

  // We also specifically want to store if this is sampled to be not recording,
  // or unsampled (=could be either sampled or not)
  return sampled === false ? traceStateWithDsc.set(MYTRACELIGHT_TRACE_STATE_SAMPLED_NOT_RECORDING, '1') : traceStateWithDsc;
}
