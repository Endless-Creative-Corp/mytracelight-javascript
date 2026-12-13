import * as MyTraceLight from '@mytracelight/node';

export function captureException(i: number): void {
  MyTraceLight.captureException(new Error(`error in loop ${i}`));
}
