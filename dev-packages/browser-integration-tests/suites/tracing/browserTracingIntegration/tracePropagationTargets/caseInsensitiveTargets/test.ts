import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'should attach tracing headers to requests whose casing differs from tracePropagationTargets',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const [, stringTargetRequest, regexTargetRequest, noMatchRequest] = await Promise.all([
      page.goto(url),
      page.waitForRequest('http://mytracelight-test-site.example/string/0'),
      page.waitForRequest('http://mytracelight-test-site.example/REGEX/1'),
      page.waitForRequest('http://mytracelight-test-site.example/no-match/2'),
    ]);

    expect(stringTargetRequest.headers()).toMatchObject({
      'mytracelight-trace': expect.any(String),
      baggage: expect.any(String),
    });

    expect(regexTargetRequest.headers()).toMatchObject({
      'mytracelight-trace': expect.any(String),
      baggage: expect.any(String),
    });

    const noMatchHeaders = noMatchRequest.headers();
    expect(noMatchHeaders['mytracelight-trace']).toBeUndefined();
    expect(noMatchHeaders['baggage']).toBeUndefined();
  },
);
