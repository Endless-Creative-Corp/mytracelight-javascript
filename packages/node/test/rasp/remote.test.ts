import { afterEach, describe, expect, it, vi } from 'vitest';
import { RaspAgent } from '../../src/rasp/agent';
import { parseRemoteSettings } from '../../src/rasp/remote';
import { INPUT_RULES, type RaspRule } from '../../src/rasp/rules';
import type { RaspConfig } from '../../src/rasp/types';
import { listen } from './helpers';

const ruleById = (id: string): RaspRule => INPUT_RULES.find(rule => rule.id === id)!;
const SQLI = ruleById('sqli.union_select');

describe('remote configuration', () => {
  let agent: RaspAgent | undefined;
  afterEach(() => agent?.close());

  const createAgent = (dsn: string, config: RaspConfig = {}, intervalMs = 3_600_000): RaspAgent =>
    (agent = new RaspAgent({ ...config, remote: { org: 'acme', project: 'shop', dsn, intervalMs } }));

  it('applies the settings of the server and keeps them when it fails', async () => {
    let fail = false;
    const requests: Array<[url: string | undefined, authorization: string | undefined]> = [];
    const origin = await listen((req, res) => {
      requests.push([req.url, req.headers.authorization]);
      res.statusCode = fail ? 502 : 200;
      res.end(
        JSON.stringify({
          mode: 'block',
          categories: { scanner: 'off' },
          disabledRules: ['xss.dom_sink'],
          allowlist: [{ route: '/cms/*', ip: '10.0.0.0/8' }],
          ssrf: 'always',
          maxBodyBytes: 100,
        }),
      );
    });
    const dsn = `${origin.replace('://', '://pubkey@')}/42`;
    const { policy } = createAgent(dsn, { categories: { sqli: 'monitor' } });
    expect(policy.modeOf(SQLI)).toBe('monitor');

    await vi.waitFor(() => expect(agent!.policy.modeOf(SQLI)).toBe('block'));
    expect(requests[0]).toEqual(['/api/0/projects/acme/shop/rasp/config/', `DSN ${dsn}`]);
    expect(agent!.policy.modeOf(ruleById('scanner.user_agent'))).toBe('off');
    expect(agent!.policy.modeOf(ruleById('xss.dom_sink'))).toBe('off');
    expect(agent!.policy).toMatchObject({ ssrf: 'always', maxBodyBytes: 100 });
    expect(agent!.policy.skipsRequest({ method: 'GET', route: '/cms/x', clientIp: '10.1.1.1' })).toBe(true);

    fail = true;
    await expect(agent!.refresh()).rejects.toThrow('502');
    expect(agent!.policy.modeOf(SQLI)).toBe('block');

    agent!.update({ mode: 'off' });
    expect(agent!.policy.modeOf(SQLI)).toBe('block');
  });

  it('polls until it is closed', async () => {
    let count = 0;
    const origin = await listen((_req, res) => {
      count++;
      res.end('{}');
    });
    createAgent(`${origin.replace('://', '://k@')}/1`, {}, 20);
    await vi.waitFor(() => expect(count).toBeGreaterThan(2));
    agent!.close();
    await new Promise(resolve => setTimeout(resolve, 50));
    const closedAt = count;
    await new Promise(resolve => setTimeout(resolve, 80));
    expect(count).toBe(closedAt);
  });

  it('uses the local configuration when the server is unreachable', async () => {
    createAgent('http://k@127.0.0.1:1/1', { mode: 'block' });
    await expect(agent!.refresh()).rejects.toThrow();
    expect(agent!.policy.modeOf(SQLI)).toBe('block');
  });

  it.each(['[]', 'null', '{"mode":"panic"}', '{"categories":{"sqli":"yes"}}', '{"allowlist":[1]}', '{"ssrf":1}', '<'])(
    'rejects %s',
    json => {
      expect(() => parseRemoteSettings(json)).toThrow();
    },
  );
});
