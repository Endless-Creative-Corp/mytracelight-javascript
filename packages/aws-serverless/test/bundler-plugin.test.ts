import { mytracelightEsbuildPlugin as nodeEsbuildPlugin } from '@mytracelight/node/esbuild';
import { describe, expect, it } from 'vitest';
import { mytracelightEsbuildPlugin } from '../src/bundler-plugin/esbuild';

describe('@mytracelight/aws-serverless bundler plugin', () => {
  it('re-exports the @mytracelight/node esbuild plugin', () => {
    expect(mytracelightEsbuildPlugin).toBe(nodeEsbuildPlugin);
  });
});
