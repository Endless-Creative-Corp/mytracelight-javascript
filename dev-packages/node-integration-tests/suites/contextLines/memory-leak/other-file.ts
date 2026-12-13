import { captureException } from './nested-file';

export function runMyTraceLight(): void {
  for (let i = 0; i < 10; i++) {
    captureException(i);
  }
}
