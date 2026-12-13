import type { Client, Options } from '@mytracelight/core';
import { applySdkMetadata, SDK_VERSION } from '@mytracelight/core';
import { describe, expect, it } from 'vitest';
import { isTargetPatched } from '../../src/integrations/helpers';
import { nestIntegration } from '../../src/integrations/nest';
import type { InjectableTarget } from '../../src/integrations/types';

function setupWithRuntimeSdk(name: string, names?: string[]): Options {
  const options: Options = {};
  applySdkMetadata(options, name, names);
  nestIntegration().setup!({ getOptions: () => options } as unknown as Client);
  return options;
}

describe('Nest', () => {
  describe('isTargetPatched', () => {
    it('should return true if target is already patched', () => {
      const target = { name: 'TestTarget', mytracelightPatchedInjectable: true, prototype: {} };
      expect(isTargetPatched(target, 'mytracelightPatchedInjectable')).toBe(true);
    });

    it('should add the patch flag and return false if target is not patched', () => {
      const target: InjectableTarget = { name: 'TestTarget', prototype: {} };
      expect(isTargetPatched(target, 'mytracelightPatchedInjectable')).toBe(false);
      expect(target.mytracelightPatchedInjectable).toBe(true);
    });
  });

  describe('SDK metadata', () => {
    it.each(['bun', 'deno', 'cloudflare', 'node'])('names the SDK `nestjs` when the %s SDK inits', runtime => {
      expect(setupWithRuntimeSdk(runtime)._metadata).toEqual({
        sdk: {
          name: 'mytracelight.javascript.nestjs',
          packages: [
            { name: 'npm:@mytracelight/nestjs', version: SDK_VERSION },
            { name: `npm:@mytracelight/${runtime}`, version: SDK_VERSION },
          ],
          version: SDK_VERSION,
        },
      });
    });

    it('keeps the metadata the NestJS SDK set', () => {
      expect(setupWithRuntimeSdk('nestjs', ['nestjs', 'node'])._metadata).toEqual({
        sdk: {
          name: 'mytracelight.javascript.nestjs',
          packages: [
            { name: 'npm:@mytracelight/nestjs', version: SDK_VERSION },
            { name: 'npm:@mytracelight/node', version: SDK_VERSION },
          ],
          version: SDK_VERSION,
        },
      });
    });
  });
});
