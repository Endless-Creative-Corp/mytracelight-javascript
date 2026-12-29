import { type InternalGlobal, stringifyForCodeInjection } from '@mytracelight/core';
import MagicString from 'magic-string';
import type { Plugin } from 'vite';
import type { ResolvedKitConfig } from './kitConfig';
import { getHooksFileName, makeEntryFileMatcher } from './svelteConfig';

export type GlobalMyTraceLightValues = {
  __mytracelight_sveltekit_output_dir?: string;
  /** The release `mytracelightHandle` adds to the pages it renders */
  __mytracelight_sveltekit_release?: string;
  MYTRACELIGHT_RELEASE?: { id?: string };
};

/**
 * Extend the `global` type with custom properties that are
 * injected by the SvelteKit SDK at build time.
 * @see packages/sveltekit/src/vite/sourcemaps.ts
 */
export type GlobalWithMyTraceLightValues = InternalGlobal & GlobalMyTraceLightValues;

export const VIRTUAL_GLOBAL_VALUES_FILE = '\0mytracelight-inject-global-values-file';

/**
 * @returns code that injects @param globalMyTraceLightValues into the global object.
 */
export function getGlobalValueInjectionCode(globalMyTraceLightValues: GlobalMyTraceLightValues): string {
  if (Object.keys(globalMyTraceLightValues).length === 0) {
    return '';
  }

  const injectedValuesCode = Object.entries(globalMyTraceLightValues)
    .map(([key, value]) => `globalThis["${key}"] = ${stringifyForCodeInjection(value)};`)
    .join('\n');

  return `${injectedValuesCode}\n`;
}

type GlobalValuesInjectionOptions = {
  getKitConfig: () => Promise<ResolvedKitConfig>;
  getAdapterOutputDir: () => Promise<string>;
  debug?: boolean;
};

/**
 * Injects SvelteKit app configuration values into the server's global object
 * so that the SDK can pick up the information at runtime.
 */
export function makeGlobalValuesInjectionPlugin(options: GlobalValuesInjectionOptions): Plugin {
  const { getKitConfig, getAdapterOutputDir, debug = false } = options;

  // The SvelteKit config is only available once Vite has resolved its plugins, so we compute
  // the injected values lazily (but only once) instead of at plugin creation time.
  let injectionValuesPromise:
    | Promise<{ globalMyTraceLightValues: GlobalMyTraceLightValues; isServerEntryFile: (id: string) => boolean }>
    | undefined;

  const getInjectionValues = (): Promise<{
    globalMyTraceLightValues: GlobalMyTraceLightValues;
    isServerEntryFile: (id: string) => boolean;
  }> =>
    (injectionValuesPromise ??= (async () => {
      const kitConfig = await getKitConfig();

      const serverHooksFile = getHooksFileName(kitConfig, 'server');
      const adapterOutputDir = await getAdapterOutputDir();

      const globalMyTraceLightValues: GlobalMyTraceLightValues = {
        __mytracelight_sveltekit_output_dir: adapterOutputDir,
      };

      if (debug) {
        console.log('[MyTraceLight SvelteKit] Global values:', globalMyTraceLightValues);
      }

      return {
        globalMyTraceLightValues,
        isServerEntryFile: makeEntryFileMatcher(kitConfig, [serverHooksFile, 'src/instrumentation.server']),
      };
    })());

  return {
    name: 'mytracelight-sveltekit-global-values-injection-plugin',

    // Eagerly, not on the first `transform`: see the note on the adapter output dir in
    // `mytracelightSvelteKit()`. Awaited so a failure surfaces as a config error, not a stray rejection.
    configResolved: async () => {
      await getInjectionValues();
    },

    resolveId: (id, _importer, _ref) => {
      if (id === VIRTUAL_GLOBAL_VALUES_FILE) {
        return {
          id: VIRTUAL_GLOBAL_VALUES_FILE,
          external: false,
          moduleSideEffects: true,
        };
      }
      return null;
    },

    load: async id => {
      if (id === VIRTUAL_GLOBAL_VALUES_FILE) {
        const { globalMyTraceLightValues } = await getInjectionValues();
        return {
          code: getGlobalValueInjectionCode(globalMyTraceLightValues),
        };
      }
      return null;
    },

    transform: async (code, id) => {
      const { isServerEntryFile } = await getInjectionValues();

      if (isServerEntryFile(id)) {
        if (debug) {
          console.log('[Global Values Plugin] Injecting global values into', id);
        }
        const ms = new MagicString(code);
        ms.append(`\n; import "${VIRTUAL_GLOBAL_VALUES_FILE}";\n`);
        return {
          code: ms.toString(),
          map: ms.generateMap({ hires: true }),
        };
      }

      return null;
    },
  };
}
