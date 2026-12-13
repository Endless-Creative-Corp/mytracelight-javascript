import * as path from 'path';
import type { MyTraceLightOptions } from './types';
import { stringifyForCodeInjection } from '@mytracelight/core';

/**
 * Creates a snippet that imports a MyTraceLight.init file.
 */
export function buildSdkInitFileImportSnippet(filePath: string): string {
  return `import "${pathToPosix(filePath)}";`;
}

/**
 * Creates a snippet that initializes MyTraceLight on the client by choosing
 * default options.
 */
export function buildClientSnippet(options: MyTraceLightOptions, releaseFromGlobal = false): string {
  return `import * as MyTraceLight from "@mytracelight/astro";

MyTraceLight.init({
  ${buildCommonInitOptions(options, releaseFromGlobal)}
  integrations: [${buildClientIntegrations(options)}],
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});`;
}

/**
 * Creates a snippet that initializes MyTraceLight on the server by choosing
 * default options.
 */
export function buildServerSnippet(options: MyTraceLightOptions): string {
  return `import * as MyTraceLight from "@mytracelight/astro";

MyTraceLight.init({
  ${buildCommonInitOptions(options)}
});`;
}

// With `releaseFromGlobal`, the SDK reads the release from the global the page HTML sets. Writing it here would put
// it into a content-hashed chunk.
const buildCommonInitOptions = (options: MyTraceLightOptions, releaseFromGlobal = false): string => {
  const release = options.release?.name
    ? stringifyForCodeInjection(options.release.name)
    : 'import.meta.env.PUBLIC_VERCEL_GIT_COMMIT_SHA';

  return `dsn: import.meta.env.PUBLIC_MYTRACELIGHT_DSN,
  debug: ${options.debug ? true : false},
  environment: import.meta.env.PUBLIC_VERCEL_ENV,${releaseFromGlobal ? '' : `\n  release: ${release},`}
  tracesSampleRate: 1.0,`;
};

/**
 * We don't include the `BrowserTracing` integration if `bundleSizeOptimizations.excludeTracing` is set.
 * The `Replay` integration, however, is always included with default sample rates in the generated snippet.
 */
const buildClientIntegrations = (options: MyTraceLightOptions): string => {
  const integrations: string[] = [];

  if (!options.bundleSizeOptimizations?.excludeTracing) {
    integrations.push('MyTraceLight.browserTracingIntegration()');
  }

  integrations.push('MyTraceLight.replayIntegration()');

  return integrations.join(', ');
};

function pathToPosix(originalPath: string): string {
  return originalPath.split(path.sep).join(path.posix.sep);
}
