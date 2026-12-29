/**
 * A function that is possibly wrapped by MyTraceLight.
 */
// eslint-disable-next-line @typescript-eslint/ban-types
export type WrappedFunction<T extends Function = Function> = T & {
  __mytracelight_wrapped__?: WrappedFunction<T>;
  __mytracelight_original__?: T;
};
