import { AsyncLocalStorage } from 'node:async_hooks';
import type { RaspAgent } from './agent';
import type { RequestInspection } from './inspection';

/** Carries the inputs of the current request to the sink checks. */
export interface RaspContext {
  agent: RaspAgent;
  request: RequestInspection;
}

const storage = /* @__PURE__ */ new AsyncLocalStorage<RaspContext>();

export function getRaspContext(): RaspContext | undefined {
  return storage.getStore();
}

export function runWithRaspContext<T>(context: RaspContext | undefined, callback: () => T): T {
  return context ? storage.run(context, callback) : callback();
}
