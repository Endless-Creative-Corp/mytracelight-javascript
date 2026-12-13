import { warnOnIgnoredAutoInstrumentOption } from '@mytracelight/bundler-plugins/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mytracelightCloudflareVitePlugin } from '../../src/vite/index';

vi.mock('@mytracelight/bundler-plugins/core', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  warnOnIgnoredAutoInstrumentOption: vi.fn(),
}));

const AUTO_INSTRUMENT_PLUGIN = 'mytracelight-cloudflare-auto-instrument';

function pluginNames(options?: Parameters<typeof mytracelightCloudflareVitePlugin>[0]): string[] {
  return mytracelightCloudflareVitePlugin(options).map(plugin => plugin.name);
}

describe('mytracelightCloudflareVitePlugin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('enables auto-instrumentation by default', () => {
    expect(pluginNames()).toContain(AUTO_INSTRUMENT_PLUGIN);
  });

  it.each([[true], [{ worker: true }], [{}]])('adds the auto-instrument plugin for `autoInstrument: %j`', option => {
    expect(pluginNames({ autoInstrument: option })).toContain(AUTO_INSTRUMENT_PLUGIN);
  });

  it.each([[false], [{ worker: false }]])('omits the auto-instrument plugin for `autoInstrument: %j`', option => {
    expect(pluginNames({ autoInstrument: option })).not.toContain(AUTO_INSTRUMENT_PLUGIN);
  });

  it('omits the auto-instrument plugin with the deprecated `autoInstrumentation: false`', () => {
    expect(pluginNames({ autoInstrumentation: false })).not.toContain(AUTO_INSTRUMENT_PLUGIN);
    expect(warnOnIgnoredAutoInstrumentOption).not.toHaveBeenCalled();
  });

  it.each([[true], [{ worker: true }], [{}]])(
    'ignores the deprecated `autoInstrumentation: false` with `autoInstrument: %j`',
    option => {
      expect(pluginNames({ autoInstrument: option, autoInstrumentation: false })).toContain(AUTO_INSTRUMENT_PLUGIN);
    },
  );

  it('ignores the deprecated `autoInstrumentation: true` with `autoInstrument: false`', () => {
    expect(pluginNames({ autoInstrument: false, autoInstrumentation: true })).not.toContain(AUTO_INSTRUMENT_PLUGIN);
    expect(warnOnIgnoredAutoInstrumentOption).toHaveBeenCalledWith('autoInstrumentation', 'autoInstrument.worker');
  });

  it('returns an inert orchestrion plugin when build-time instrumentation is disabled', () => {
    expect(pluginNames({ buildTimeInstrumentation: false })).toContain('mytracelight-orchestrion-disabled');
  });
});
