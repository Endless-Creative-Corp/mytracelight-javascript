import { describe, expect, it } from 'vitest';
import * as MyTraceLightClient from '../src/client';
import * as MyTraceLightServer from '../src/server';

describe('SvelteKit SDK', () => {
  // This is a place holder test at best to satisfy the test runner
  it('exports client and server SDKs', () => {
    expect(MyTraceLightClient).toBeDefined();
    expect(MyTraceLightServer).toBeDefined();
    expect(MyTraceLightClient.init).toBeDefined();
    expect(MyTraceLightServer.init).toBeDefined();
  });
});
