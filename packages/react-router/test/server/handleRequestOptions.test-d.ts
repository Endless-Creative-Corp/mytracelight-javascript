import { describe, expectTypeOf, it } from 'vitest';
import type { MyTraceLightHandleRequestOptions } from '../../src/server/createMyTraceLightHandleRequest';
import type { MyTraceLightWebStreamHandleRequestOptions } from '../../src/server/handleRequestTypes';

describe('handleRequest options', () => {
  it('keeps the Node-specific options required', () => {
    expectTypeOf<MyTraceLightHandleRequestOptions>().toHaveProperty('renderToPipeableStream');
    expectTypeOf<MyTraceLightHandleRequestOptions>().toHaveProperty('createReadableStreamFromReadable');
    expectTypeOf<undefined>().not.toExtend<MyTraceLightHandleRequestOptions['renderToPipeableStream']>();
    expectTypeOf<undefined>().not.toExtend<MyTraceLightHandleRequestOptions['createReadableStreamFromReadable']>();
  });

  it('keeps the shared options optional except ServerRouter', () => {
    expectTypeOf<{ ServerRouter: MyTraceLightHandleRequestOptions['ServerRouter'] }>().toExtend<
      Pick<MyTraceLightHandleRequestOptions, 'ServerRouter'>
    >();
    expectTypeOf<Pick<MyTraceLightHandleRequestOptions, 'streamTimeout' | 'botRegex' | 'getNonce'>>().toEqualTypeOf<
      Partial<Pick<MyTraceLightHandleRequestOptions, 'streamTimeout' | 'botRegex' | 'getNonce'>>
    >();
  });

  it('shares the same base options between the Node and Web Streams handlers', () => {
    expectTypeOf<MyTraceLightHandleRequestOptions['ServerRouter']>().toEqualTypeOf<
      MyTraceLightWebStreamHandleRequestOptions['ServerRouter']
    >();
    expectTypeOf<MyTraceLightHandleRequestOptions['getNonce']>().toEqualTypeOf<
      MyTraceLightWebStreamHandleRequestOptions['getNonce']
    >();
  });
});
