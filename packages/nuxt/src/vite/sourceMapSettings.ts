import { hasSourceMapUploadCredentials } from '@mytracelight/bundler-plugins/core';
import { resolveSourceMapsFeatures } from '@mytracelight/core';
import type { MyTraceLightNuxtModuleOptions } from '../common/types';

/** A valid source map setting */
export type SourceMapSetting = boolean | 'hidden' | 'inline';

/** Returns the Nuxt source map setting that applies to the given runtime. */
export function extractNuxtSourceMapSetting(
  nuxt: { options: { sourcemap?: SourceMapSetting | { server?: SourceMapSetting; client?: SourceMapSetting } } },
  runtime: 'client' | 'server' | undefined,
): SourceMapSetting | undefined {
  if (!runtime) {
    return undefined;
  } else {
    return typeof nuxt.options?.sourcemap === 'boolean' || typeof nuxt.options?.sourcemap === 'string'
      ? nuxt.options.sourcemap
      : nuxt.options?.sourcemap?.[runtime];
  }
}

/**
 * Validates that source map settings are consistent between Nuxt and Vite/Nitro configurations.
 * Logs a warning if conflicting settings are detected.
 */
export function validateDifferentSourceMapSettings({
  nuxtSettingKey,
  nuxtSettingValue,
  otherSettingKey,
  otherSettingValue,
}: {
  nuxtSettingKey: string;
  nuxtSettingValue?: SourceMapSetting;
  otherSettingKey: string;
  otherSettingValue?: SourceMapSetting;
}): void {
  if (nuxtSettingValue !== otherSettingValue) {
    console.warn(
      `[MyTraceLight] Source map generation settings are conflicting. MyTraceLight uses \`${nuxtSettingKey}: ${nuxtSettingValue}\`. However, a conflicting setting was discovered (\`${otherSettingKey}: ${otherSettingValue}\`). This setting was probably explicitly set in your configuration. MyTraceLight won't override this setting but it may affect source maps generation and upload. Without source maps, code snippets on the MyTraceLight Issues page will remain minified.`,
    );
  }
}

/**
 * Whether MyTraceLight turns source maps on that the user did not set: when it uploads them, or when
 * `sourcemaps.delete: false` keeps them for a manual upload.
 */
export function mytracelightEnablesSourceMaps(moduleOptions: MyTraceLightNuxtModuleOptions): boolean {
  const { sourcemaps } = moduleOptions;
  const { injectDebugIds, upload, legacyDisable } = resolveSourceMapsFeatures(sourcemaps);
  // TODO(v2): Remove the `disable-upload` case along with `sourcemaps.disable`.
  return (
    legacyDisable === 'disable-upload' ||
    (upload && hasSourceMapUploadCredentials(moduleOptions)) ||
    (sourcemaps?.delete === false && injectDebugIds)
  );
}

/** Logs that the user's source map setting is kept. */
export function logKeepEnabledSourceMapSetting(
  mytracelightNuxtModuleOptions: MyTraceLightNuxtModuleOptions,
  settingKey: string,
  settingValue: string,
): void {
  if (mytracelightNuxtModuleOptions.debug) {
    console.log(
      `[MyTraceLight] \`${settingKey}\` is enabled with \`${settingValue}\`. This will correctly un-minify the code snippet on the MyTraceLight Issue Details page.`,
    );
  }
}

/** Warns that the user turned source maps off. */
export function warnExplicitlyDisabledSourceMap(settingKey: string, isDebug: boolean | undefined): void {
  if (isDebug) {
    console.warn(
      `[MyTraceLight] Source map generation is currently disabled in your Vite configuration (\`${settingKey}: false \`). This setting is either a default setting or was explicitly set in your configuration. MyTraceLight won't override this setting. Without source maps, code snippets on the MyTraceLight Issues page will remain minified. To show unminified code, enable source maps in \`${settingKey}\` (e.g. by setting them to \`hidden\`).`,
    );
  } else {
    console.warn(`[MyTraceLight] Source map generation (\`${settingKey}\`) is disabled in your Vite configuration.`);
  }
}

/** Logs that MyTraceLight turned source maps on. */
export function logMyTraceLightEnablesSourceMap(settingKey: string, settingValue: string): void {
  console.log(
    `[MyTraceLight] Enabled source map generation in the build options with \`${settingKey}: ${settingValue}\`.`,
  );
}
