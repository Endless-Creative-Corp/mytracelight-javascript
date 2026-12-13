import type { BuildTimeOptionsBase } from '@mytracelight/core';
import type { NitroConfig } from 'nitro/types';
import { createNitroModule } from './module';
import { createOrchestrionModule } from './orchestrion';
import { configureSourcemapSettings } from './sourceMaps';

export type MyTraceLightNitroOptions = BuildTimeOptionsBase;

/**
 * Modifies the passed in Nitro configuration with automatic build-time instrumentation.
 */
export function withMyTraceLightConfig(config: NitroConfig, mytracelightOptions?: MyTraceLightNitroOptions): NitroConfig {
  const mytracelightConfig = setupMyTraceLightNitroModule(config, mytracelightOptions);

  // Not part of `setupMyTraceLightNitroModule`, as framework SDKs that use it add the transform themselves.
  if (mytracelightOptions?.buildTimeInstrumentation !== false) {
    mytracelightConfig.modules?.push(createOrchestrionModule());
  }

  return mytracelightConfig;
}

/**
 * Sets up the MyTraceLight Nitro module, useful for meta framework integrations.
 */
export function setupMyTraceLightNitroModule(
  config: NitroConfig,
  moduleOptions?: MyTraceLightNitroOptions,
  _serverConfigFile?: string,
): NitroConfig {
  if (!config.tracingChannel) {
    config.tracingChannel = true;
  }

  const { mytracelightEnabledSourcemaps } = configureSourcemapSettings(config, moduleOptions);

  config.modules = config.modules || [];
  config.modules.push(createNitroModule(moduleOptions, mytracelightEnabledSourcemaps));

  return config;
}
