import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../utils/helpers';

mytracelightTest(
  'should parse function identifiers that contain protocol names correctly @firefox',
  async ({ getLocalTestUrl, page, runInChromium, runInFirefox, runInWebkit }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);
    const frames = eventData.exception?.values?.[0].stacktrace?.frames;

    runInChromium(() => {
      expect(frames).toMatchObject([
        { function: '?' },
        { function: '?' },
        { function: 'decodeBlob' },
        { function: 'readFile' },
        { function: 'httpsCall' },
        { function: 'webpackDevServer' },
        { function: 'Response.httpCode' },
      ]);
    });

    runInFirefox(() => {
      expect(frames).toMatchObject([
        { function: '?' },
        { function: '?' },
        { function: 'decodeBlob' },
        { function: 'readFile' },
        { function: 'httpsCall' },
        { function: 'webpackDevServer' },
        { function: 'httpCode' },
      ]);
    });

    runInWebkit(() => {
      expect(frames).toMatchObject([
        { function: 'global code' },
        { function: '?' },
        { function: 'decodeBlob' },
        { function: 'readFile' },
        { function: 'httpsCall' },
        { function: 'webpackDevServer' },
        { function: 'httpCode' },
      ]);
    });
  },
);

mytracelightTest(
  'should not add any part of the function identifier to beginning of filename',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);

    expect(eventData.exception?.values?.[0].stacktrace?.frames).toMatchObject(
      // specifically, we're trying to avoid values like `Blob@file://path/to/file` in frames with function names like `makeBlob`
      Array(7).fill({ filename: expect.stringMatching(/^http:\/?/) }),
    );
  },
);
