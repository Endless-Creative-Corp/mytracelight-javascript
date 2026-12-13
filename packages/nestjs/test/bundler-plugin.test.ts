import { mytracelightWebpackPlugin as nodeWebpackPlugin } from '@mytracelight/node/webpack';
import { describe, expect, it } from 'vitest';
import { mytracelightWebpackPlugin } from '../src/bundler-plugin/webpack';

describe('@mytracelight/nestjs bundler plugin', () => {
  it('re-exports the @mytracelight/node webpack plugin', () => {
    expect(mytracelightWebpackPlugin).toBe(nodeWebpackPlugin);
  });
});
