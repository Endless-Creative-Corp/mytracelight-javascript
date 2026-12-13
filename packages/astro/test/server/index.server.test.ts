import { describe, expect, it } from 'vitest';
import mytracelightAstroIntegration from '../../src/index.integration';
// oxlint-disable-next-line typescript/no-deprecated
import mytracelightAstro from '../../src/index.server';

describe('server SDK', () => {
  it('exports the astro integration as a default export', () => {
    expect(mytracelightAstro).toBe(mytracelightAstroIntegration);
  });
});
