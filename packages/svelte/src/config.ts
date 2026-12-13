import { componentTrackingPreprocessor, defaultComponentTrackingOptions } from './preprocessors';
import type { PreprocessorGroup, MyTraceLightPreprocessorGroup, MyTraceLightSvelteConfigOptions, SvelteConfig } from './types';

const defaultMyTraceLightOptions: MyTraceLightSvelteConfigOptions = {
  componentTracking: defaultComponentTrackingOptions,
};

/**
 * Add MyTraceLight options to the Svelte config to be exported from the user's `svelte.config.js` file.
 *
 * @param originalConfig The existing config to be exported prior to adding MyTraceLight
 * @param mytracelightOptions The configuration of the MyTraceLight-added options
 *
 * @return The wrapped and modified config to be exported
 */
export function withMyTraceLightConfig(
  originalConfig: SvelteConfig,
  mytracelightOptions?: MyTraceLightSvelteConfigOptions,
): SvelteConfig {
  const mergedOptions = {
    ...defaultMyTraceLightOptions,
    ...mytracelightOptions,
    componentTracking: {
      ...defaultMyTraceLightOptions.componentTracking,
      ...mytracelightOptions?.componentTracking,
    },
  };

  const originalPreprocessors = getOriginalPreprocessorArray(originalConfig);

  // Bail if users already added the preprocessor
  if (originalPreprocessors.find((p: PreprocessorGroup) => !!(p as MyTraceLightPreprocessorGroup).mytracelightId)) {
    return originalConfig;
  }

  const mergedPreprocessors = [...originalPreprocessors];
  if (mergedOptions.componentTracking.trackComponents) {
    mergedPreprocessors.unshift(componentTrackingPreprocessor(mergedOptions.componentTracking));
  }

  return {
    ...originalConfig,
    preprocess: mergedPreprocessors,
  };
}

/**
 * Standardizes the different ways the user-provided preprocessor option can be specified.
 * Users can specify an array of preprocessors, a single one or no preprocessor.
 *
 * @param originalConfig the user-provided svelte config oject
 * @return an array of preprocessors or an empty array if no preprocessors were specified
 */
function getOriginalPreprocessorArray(originalConfig: SvelteConfig): PreprocessorGroup[] {
  if (originalConfig.preprocess) {
    if (Array.isArray(originalConfig.preprocess)) {
      return originalConfig.preprocess;
    }
    return [originalConfig.preprocess];
  }
  return [];
}
