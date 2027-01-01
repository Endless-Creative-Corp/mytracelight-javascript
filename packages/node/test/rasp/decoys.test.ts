import { afterEach, describe, expect, it, vi } from 'vitest';
import { rasp, RaspAgent, RaspBlockedError, requestDataIntegration, withIsolationScope } from '../../src';
import { hashDecoyPath, hashDecoys, hashDecoyValue } from '../../src/rasp/decoys';
import type { RaspConfig, RaspDetection } from '../../src/rasp/types';
import { cleanupOtel } from '../helpers/mockSdkInit';
import { captureEvents, createInspection, listen, recordingAgent } from './helpers';

const PATH = '/internal/backup';
const KEY = 'key_live_0123456789abcdef0123456789abcdef';
// SHA-256 of the two values above: the server sends these.
const PATH_HASH = 'd90c7891e2b5f60dbb715e14a3ed136bf70967e57ef5b6fb8079f54e85d15cec';
const KEY_HASH = '99271f3bdf3b2fe4dd6333cb80586b9e80a6a2a0aa119a7a9df0eea65e5bc50f';

const decoys = { paths: [PATH], values: [KEY] };
const basic = (pair: string): string => `Basic ${Buffer.from(pair).toString('base64')}`;
/** Starts a server whose events carry the request data, like with the default integrations. */
const serve = (agent: RaspAgent): Promise<string> =>
  listen((req, res) =>
    withIsolationScope(scope => {
      const headers = req.headers as Record<string, string>;
      const normalizedRequest = { method: req.method, url: `http://x${req.url}`, headers, data: `body ${KEY}` };
      scope.setSDKProcessingMetadata({ normalizedRequest });
      rasp.middleware(agent)(req, res, () => res.end('ok'));
    }),
  );

afterEach(cleanupOtel);

it('hashes paths and values like the server', () => {
  for (const path of [PATH, '/Internal/Backup/', ' /INTERNAL/backup// ', '/internal/backup?x=1']) {
    expect(hashDecoyPath(path)).toBe(PATH_HASH);
  }
  expect(hashDecoyPath('')).toBe(hashDecoyPath('/'));
  expect(hashDecoyValue(` ${KEY} `)).toBe(KEY_HASH);
});

it('ignores malformed decoys and limits their number', () => {
  const malformed = hashDecoys({ paths: ['', 'no-slash', 1 as any], values: ['short', 'x'.repeat(257)] })!;
  expect([malformed.paths.size, malformed.values.size]).toEqual([0, 0]);
  const numbers = Array.from({ length: 600 }, (_, i) => i);
  const many = hashDecoys({ paths: numbers.map(i => `/p${i}`), values: numbers.map(i => `value-0123456789-${i}`) })!;
  expect([many.paths.size, many.values.size]).toEqual([500, 500]);
});

it('does not list the decoy rules', () => {
  expect(rasp.getRules().filter(rule => rule.category === 'decoy')).toEqual([]);
});

describe('decoy paths', () => {
  it('blocks with the requested path as route', async () => {
    const { agent, detections } = recordingAgent({ mode: 'block', decoys });
    const url = await serve(agent);
    const response = await fetch(`${url}/Internal/Backup/?a=b`);
    expect(response.status).toBe(403);
    expect(detections).toEqual([
      expect.objectContaining({
        rule: 'decoy.path',
        category: 'decoy',
        severity: 'critical',
        score: 100,
        location: 'path',
        route: '/Internal/Backup/',
        eventId: response.headers.get(rasp.REQUEST_ID_HEADER),
      }),
    ]);
    expect((await fetch(`${url}/%69nternal%2Fbackup`)).status).toBe(403);
    expect(detections[1]?.route).toBe('/%69nternal%2Fbackup');
    for (const path of ['/internal', '/internal/backup/x', '/', '/x?p=/internal/backup']) {
      expect((await fetch(url + path)).status).toBe(200);
    }
  });
});

describe('decoy credentials', () => {
  const form = 'application/x-www-form-urlencoded';
  const multipart = `--XX\r\nContent-Disposition: form-data; name="key"\r\n\r\n${KEY}\r\n--XX--\r\n`;

  it.each<
    [name: string, query: string, headers: Record<string, string>, body: string, location: string, param: string]
  >([
    ['bearer', '', { authorization: `bearer  ${KEY} ` }, '', 'header', 'authorization'],
    ['basic user', '', { authorization: basic(`${KEY}:`) }, '', 'header', 'authorization'],
    ['basic password', '', { authorization: basic(`u:${KEY}`) }, '', 'header', 'authorization'],
    ['api key', '', { 'X-API-Key': KEY }, '', 'header', 'x-api-key'],
    ['auth token', '', { 'X-Auth-Token': KEY }, '', 'header', 'x-auth-token'],
    ['cookie', '', { cookie: `a=b; sid=${KEY}` }, '', 'cookie', 'sid'],
    ['encoded cookie', '', { cookie: `sid=%6b${KEY.slice(1)}` }, '', 'cookie', 'sid'],
    ['query', `?a=1&key=%6b${KEY.slice(1)}`, {}, '', 'query', 'key'],
    ['form', '', { 'content-type': form }, `key=${KEY}`, 'form', 'key'],
    ['multipart', '', { 'content-type': 'multipart/form-data; boundary=XX' }, multipart, 'form', 'key'],
    ['json', '', { 'content-type': 'application/json' }, `{"auth":{"keys":["x","${KEY}"]}}`, 'json', 'auth.keys'],
  ])('%s', async (_name, query, headers, body, location, param) => {
    const events = captureEvents([requestDataIntegration()]);
    const { agent, detections } = recordingAgent({ mode: 'block', decoys });
    const response = await fetch((await serve(agent)) + query, { method: 'POST', headers, body: body || undefined });
    expect(response.status).toBe(403);
    expect(detections).toMatchObject([{ rule: 'decoy.credential', location, param, sample: '[decoy credential]' }]);

    await vi.waitFor(() => expect(events).toHaveLength(1));
    const error = new RaspBlockedError(detections[0] as RaspDetection, 403);
    const output = [
      JSON.stringify(events),
      await response.text(),
      JSON.stringify([...response.headers]),
      String(error),
    ];
    for (const text of output) {
      expect(text).not.toContain(KEY.slice(1));
      expect(text).not.toContain(KEY_HASH);
      expect(text).not.toContain(basic(`u:${KEY}`).slice(6));
    }
    expect(JSON.stringify(detections)).not.toContain(KEY_HASH);
  });

  it('is not sampled by other rules', () => {
    const value = "' or 1=1 -- decoy";
    const inspection = createInspection(new RaspAgent({ decoys: { values: [value] } }));
    inspection.inspectValue('json', 'k', value);
    expect(inspection.takeHits().map(hit => hit.sample)).toEqual(['[decoy credential]']);
  });

  it('is not hidden by noise', () => {
    const inspection = createInspection(new RaspAgent({ decoys }));
    inspection.inspectPairs(
      'query',
      `a=<script>&b=1+union+select+1&c=%00&d=../../../etc/passwd&e=\${jndi:x}&f={{7*7}}&g=http://127.0.0.1/&h=x;id&i=file://x&key=${KEY}`,
    );
    const hits = inspection.takeHits();
    expect(hits.length).toBeGreaterThan(8);
    expect(hits.at(-1)?.rule.id).toBe('decoy.credential');
  });
});

it.each<[name: string, config: RaspConfig, status: number, hits: number]>([
  ['monitor', {}, 200, 2],
  ['block', { mode: 'block' }, 403, 2],
  ['off', { mode: 'off' }, 200, 0],
  ['category off', { mode: 'block', categories: { decoy: 'off' } }, 200, 0],
  ['category only', { mode: 'off', categories: { decoy: 'block' } }, 403, 2],
  ['disabled rule', { mode: 'block', disabledRules: ['decoy.path'] }, 403, 1],
  ['allowlisted address', { mode: 'block', allowlist: [{ ip: '127.0.0.0/8' }] }, 200, 0],
  ['allowlisted route', { mode: 'block', allowlist: [{ route: PATH }] }, 200, 0],
])('mode: %s', async (_name, config, status, hits) => {
  const { agent, detections } = recordingAgent({ ...config, decoys });
  const response = await fetch((await serve(agent)) + PATH, { headers: { 'x-api-key': KEY } });
  expect(response.status).toBe(status);
  expect(detections).toHaveLength(hits);
});

it('has nothing to inspect without decoys when everything else is off', () => {
  expect(new RaspAgent({ mode: 'off', categories: { decoy: 'block' } }).policy.allOff).toBe(true);
});

it('deduplicates reports per decoy, without the rate limit', async () => {
  const events = captureEvents();
  const { agent, detections } = recordingAgent({ decoys, reportBurst: 1, reportsPerMinute: 1 });
  const url = await serve(agent);
  for (let i = 0; i < 4; i++) {
    await fetch(`${url}/${i}?x=%3Cscript%3E`);
  }
  for (let i = 0; i < 4; i++) {
    await fetch(url + (i % 2 ? PATH : '/Internal/Backup/'));
    await fetch(`${url}/r${i}?key=${KEY}`);
  }
  expect(detections).toHaveLength(12);
  await vi.waitFor(() => expect(events).toHaveLength(3));
  expect(events.map(event => event.tags?.['rasp.rule']).sort()).toEqual([
    'decoy.credential',
    'decoy.path',
    'xss.script_tag',
  ]);
});

it('replaces the local decoys with the ones of the server', async () => {
  let body = '{}';
  const origin = await listen((_req, res) => res.end(body));
  const dsn = `${origin.replace('://', '://k@')}/1`;
  const agent = new RaspAgent({ decoys: { paths: ['/local'] }, remote: { org: 'o', project: 'p', dsn } });
  const hits = (path: string): number => {
    const inspection = createInspection(agent, path);
    inspection.checkDecoyPath();
    inspection.inspectHeader('X-Api-Key', KEY);
    return inspection.takeHits().length;
  };
  const cases: Array<[body: string, local: number, remote: number, other: number]> = [
    ['{}', 1, 0, 0],
    ['{"decoys":null}', 1, 0, 0],
    ['{"decoys":"x"}', 1, 0, 0],
    [`{"decoys":{"paths":["${PATH_HASH}","zz",1,null],"values":["${KEY_HASH.toUpperCase()}"]}}`, 1, 2, 1],
    [`{"decoys":{"paths":{"a":1},"values":["${KEY_HASH}"]}}`, 1, 1, 1],
    ['{"decoys":{}}', 0, 0, 0],
  ];
  try {
    for (const [json, ...expected] of cases) {
      body = json;
      await agent.refresh();
      expect([hits('/local'), hits(PATH), hits('/other')], json).toEqual(expected);
    }
  } finally {
    agent.close();
  }
});
