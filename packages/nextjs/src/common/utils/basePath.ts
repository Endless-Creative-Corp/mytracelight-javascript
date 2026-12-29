import { GLOBAL_OBJ } from '@mytracelight/core';

const globalWithInjectedValues = GLOBAL_OBJ as typeof GLOBAL_OBJ & {
  _mytracelightBasePath?: string;
};

/**
 * The app's `basePath`, which `withMyTraceLightConfig` injects. The client bundle reads it from `env`. On the server,
 * `@mytracelight/nextjs` is external, so `env` isn't inlined there and it reads the injected global instead.
 */
export function getInjectedBasePath(): string | undefined {
  return process.env._mytracelightBasePath || globalWithInjectedValues._mytracelightBasePath;
}
