import { describe, expect, it, test } from 'vitest';
import { getEnvelopeEndpointWithUrlEncodedAuth, getReportDialogEndpoint } from '../../src/api';
import type { DsnComponents } from '../../src/types/dsn';
import type { SdkInfo } from '../../src/types/sdkinfo';
import { makeDsn } from '../../src/utils/dsn';

const ingestDsn = 'https://abc@xxxx.ingest.mytracelight.my.id:1234/subpath/123';
const dsnPublic = 'https://abc@mytracelight.my.id:1234/subpath/123';
const tunnel = 'https://hello.com/world';
const sdkInfo = { name: 'mytracelight.javascript.browser', version: '12.31.12' };

const dsnPublicComponents = makeDsn(dsnPublic)!;

describe('API', () => {
  describe('getEnvelopeEndpointWithUrlEncodedAuth', () => {
    it.each([
      [
        "doesn't include `mytracelight_client` when called with only DSN",
        dsnPublicComponents,
        undefined,
        undefined,
        'https://mytracelight.my.id:1234/subpath/api/123/envelope/?mytracelight_version=7&mytracelight_key=abc',
      ],
      ['uses `tunnel` value when called with `tunnel` option', dsnPublicComponents, tunnel, undefined, tunnel],
      [
        'uses `tunnel` value when called with `tunnel` and `sdkInfo` options',
        dsnPublicComponents,
        tunnel,
        sdkInfo,
        tunnel,
      ],
      [
        'includes `mytracelight_client` when called with `sdkInfo` in options and no tunnel',
        dsnPublicComponents,
        undefined,
        sdkInfo,
        'https://mytracelight.my.id:1234/subpath/api/123/envelope/?mytracelight_version=7&mytracelight_key=abc&mytracelight_client=mytracelight.javascript.browser%2F12.31.12',
      ],
    ])(
      '%s',
      (
        _testName: string,
        dsnComponents: DsnComponents,
        tunnel: string | undefined,
        sdkInfo: SdkInfo | undefined,
        expected: string,
      ) => {
        expect(getEnvelopeEndpointWithUrlEncodedAuth(dsnComponents, tunnel, sdkInfo)).toBe(expected);
      },
    );
  });

  describe('getReportDialogEndpoint', () => {
    test.each([
      [
        'with Ingest DSN',
        ingestDsn,
        {},
        'https://xxxx.ingest.mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@xxxx.ingest.mytracelight.my.id:1234/subpath/123',
      ],
      [
        'with Public DSN',
        dsnPublic,
        {},
        'https://mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@mytracelight.my.id:1234/subpath/123',
      ],
      [
        'with Public DSN and dynamic options',
        dsnPublic,
        { eventId: 'abc', testy: '2' },
        'https://mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@mytracelight.my.id:1234/subpath/123&eventId=abc&testy=2',
      ],
      [
        'with Public DSN, dynamic options and user name and email',
        dsnPublic,
        {
          eventId: 'abc',
          user: {
            email: 'email',
            name: 'yo',
          },
        },
        'https://mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@mytracelight.my.id:1234/subpath/123&eventId=abc&name=yo&email=email',
      ],
      [
        'with Public DSN and user name',
        dsnPublic,
        {
          user: {
            name: 'yo',
          },
        },
        'https://mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@mytracelight.my.id:1234/subpath/123&name=yo',
      ],
      [
        'with Public DSN and user email',
        dsnPublic,
        {
          user: {
            email: 'email',
          },
        },
        'https://mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@mytracelight.my.id:1234/subpath/123&email=email',
      ],
      [
        'with Public DSN, dynamic options and undefined user',
        dsnPublic,
        {
          eventId: 'abc',
          user: undefined,
        },
        'https://mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@mytracelight.my.id:1234/subpath/123&eventId=abc',
      ],
      [
        'with Public DSN and undefined user',
        dsnPublic,
        { user: undefined },
        'https://mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@mytracelight.my.id:1234/subpath/123',
      ],
      [
        'with Public DSN and onClose callback',
        dsnPublic,
        { onClose: () => {} },
        'https://mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@mytracelight.my.id:1234/subpath/123',
      ],
      [
        'with Public DSN and onError callback',
        dsnPublic,
        { onError: () => {} },
        'https://mytracelight.my.id:1234/subpath/api/embed/error-page/?dsn=https://abc@mytracelight.my.id:1234/subpath/123',
      ],
    ])(
      '%s',
      (
        _: string,
        dsn: Parameters<typeof getReportDialogEndpoint>[0],
        options: Parameters<typeof getReportDialogEndpoint>[1],
        output: ReturnType<typeof getReportDialogEndpoint>,
      ) => {
        expect(getReportDialogEndpoint(dsn, options)).toBe(output);
      },
    );
  });
});
