import { defineHandler } from 'nitro/h3';

export default defineHandler(() => {
  const orchestrion = (globalThis as { __MYTRACELIGHT_ORCHESTRION__?: { runtime?: string[] } }).__MYTRACELIGHT_ORCHESTRION__;
  return { runtimeInjection: Array.isArray(orchestrion?.runtime) };
});
