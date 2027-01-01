import { debug } from '@mytracelight/core';
import { DEBUG_BUILD } from '../debug-build';
import { RaspBlockedError } from './error';

/** Runs `callback`. Only a deliberate block gets through: any other error must not break the application. */
export function failOpen(callback: () => void): void {
  try {
    callback();
  } catch (error) {
    if (error instanceof RaspBlockedError) {
      throw error;
    }
    DEBUG_BUILD && debug.error('[RASP] Internal error, the check is skipped:', error);
  }
}
