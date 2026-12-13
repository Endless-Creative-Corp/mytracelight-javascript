import { setTunnelDefaults } from '@mytracelight/core/server';
import { instrumentNitroTasks } from '@mytracelight/server-utils';
import { definePlugin } from 'nitro';
import { useRuntimeConfig } from 'nitro/runtime-config';
// @ts-expect-error - This is a virtual module
import { tasks } from '#nitro/virtual/tasks';
import { captureErrorHook } from '../hooks/captureErrorHook';

export default definePlugin(nitroApp => {
  nitroApp.hooks.hook('error', captureErrorHook);
  instrumentNitroTasks(tasks);

  // The runtime answers managed tunnel requests, under Nitro's `baseURL` unless a framework serves the app under
  // another prefix: `@mytracelight/solidstart` sets `mytracelightTunnelBasePath` to Vite's `base`.
  const runtimeConfig = useRuntimeConfig() as { app?: { baseURL?: string }; mytracelightTunnelBasePath?: string };
  setTunnelDefaults({ basePath: runtimeConfig.mytracelightTunnelBasePath || runtimeConfig.app?.baseURL });
});
