import { expect, test } from '@playwright/test';
import { SDK_VERSION } from '@mytracelight/core';
import { waitForError } from '@mytracelight-internal/test-utils';
import { APP_NAME, RUNTIME } from './constants';

test('sends the Hono SDK info and does not install the default Hono integration', async ({ baseURL }) => {
  const errorPromise = waitForError(
    APP_NAME,
    event => event.exception?.values?.[0]?.value === 'Error for the SDK test',
  );

  await fetch(`${baseURL}/sdk-error`);

  const errorEvent = await errorPromise;

  expect(errorEvent.sdk).toMatchObject({
    name: 'mytracelight.javascript.hono',
    version: SDK_VERSION,
    packages: [
      { name: 'npm:@mytracelight/hono', version: SDK_VERSION },
      { name: `npm:@mytracelight/${RUNTIME}`, version: SDK_VERSION },
    ],
  });
  // The runtime SDKs install Hono by default. The `mytracelight()` middleware instruments Hono instead.
  expect(errorEvent.sdk?.integrations).not.toContain('Hono');
});
