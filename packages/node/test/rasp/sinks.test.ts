import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import * as http from 'node:http';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { rasp, RaspAgent, RaspBlockedError } from '../../src';
import { listen, recordingAgent, withInputs } from './helpers';

const blocking = new RaspAgent({ mode: 'block' });

function ruleOf(callback: () => unknown): string | undefined {
  try {
    callback();
  } catch (error) {
    return rasp.getBlockedDetection(error)?.rule ?? String(error);
  }
  return undefined;
}

async function ruleOfAsync(promise: Promise<unknown>): Promise<string | undefined> {
  return promise.then(
    () => undefined,
    error => rasp.getBlockedDetection(error)?.rule ?? String(error),
  );
}

describe('checkSql', () => {
  it.each([
    ['tautology in literal', 'name=x%27%20OR%20%271%27%3D%271', "SELECT * FROM u WHERE name = 'x' OR '1'='1'", true],
    [
      'numeric union',
      'id=1%20UNION%20SELECT%20pass%20FROM%20users',
      'SELECT * FROM t WHERE id = 1 UNION SELECT pass FROM users',
      true,
    ],
    ['stacked', 'id=1;DROP%20TABLE%20t', 'SELECT * FROM t WHERE id = 1;DROP TABLE t', true],
    ['comment', 'u=admin%27--', "SELECT * FROM u WHERE user = 'admin'--' AND pw = 'x'", true],
    ['numeric or', 'id=5%20or%201%3D1', 'DELETE FROM t WHERE id = 5 or 1=1', true],
    ['quote escaped by doubling', 'name=O%27Brien', "SELECT * FROM u WHERE name = 'O''Brien'", false],
    ['quote escaped by backslash', 'name=O%27Brien', "SELECT * FROM u WHERE name = 'O\\'Brien'", false],
    ['parameterized', 'name=x%27%20OR%20%271%27%3D%271', 'SELECT * FROM u WHERE name = $1', false],
    ['inside literal', 'q=a%20or%20b', "SELECT * FROM posts WHERE body LIKE '%a or b%'", false],
    ['order by column list', 'sort=created_at%20desc', 'SELECT * FROM t ORDER BY created_at desc', false],
    ['in list', 'ids=1,2,3', 'SELECT * FROM t WHERE id IN (1,2,3)', false],
    ['dotted identifier', 'col=t.name', 'SELECT t.name FROM t', false],
    ['dollar quoted', 'q=x%27%20or%20%271', "SELECT $$x' or '1$$", false],
    ['in comment', 'q=a%20or%20b', 'SELECT 1 /* a or b */', false],
  ])('%s', (_name, query, sql, injected) => {
    expect(ruleOf(() => withInputs(blocking, query, () => rasp.checkSql(sql)))).toBe(
      injected ? 'sqli.sink_structure' : undefined,
    );
  });

  it('reports without blocking in monitor mode', () => {
    const { agent, detections } = recordingAgent();
    const json = JSON.stringify({ filter: { name: "x' OR '1'='1" } });
    withInputs(agent, '', () => rasp.checkSql("SELECT * FROM u WHERE name = 'x' OR '1'='1'"), json);
    expect(detections).toEqual([
      expect.objectContaining({
        rule: 'sqli.sink_structure',
        sink: 'sql',
        location: 'json',
        param: 'filter.name',
        blocked: false,
      }),
    ]);
  });

  it('does nothing outside a request', () => {
    expect(() => rasp.checkSql("SELECT 1 OR '1'='1'")).not.toThrow();
  });

  it('applies allowlist entries only with includeSinks', () => {
    const agent = new RaspAgent({
      mode: 'block',
      allowlist: [{ param: 'query:raw', includeSinks: true }, { param: 'query:q' }],
    });
    withInputs(agent, 'raw=1%20or%201%3D1&q=2%20or%202%3D2', () => {
      expect(() => rasp.checkSql('SELECT * FROM t WHERE a = 1 or 1=1')).not.toThrow();
      expect(() => rasp.checkSql('SELECT * FROM t WHERE a = 2 or 2=2')).toThrow(RaspBlockedError);
    });
  });

  it('still blocks when reporting fails', () => {
    const agent = new RaspAgent({
      mode: 'block',
      onDetection: () => {
        throw new Error('broken callback');
      },
    });
    withInputs(agent, 'id=5%20or%201%3D1', () => {
      expect(() => rasp.checkSql('DELETE FROM t WHERE id = 5 or 1=1')).toThrow(RaspBlockedError);
    });
  });

  it('stays fast with many inputs', () => {
    const query = Array.from({ length: 20_000 }, () => 'a=x%20').join('&');
    const sql = `SELECT ${"'x y', ".repeat(2000)} 1`;
    const start = performance.now();
    withInputs(blocking, query, () => rasp.checkSql(sql));
    expect(performance.now() - start).toBeLessThan(4000);
  });
});

describe('checkCommand', () => {
  const platform = Object.getOwnPropertyDescriptor(process, 'platform')!;
  afterEach(() => Object.defineProperty(process, 'platform', platform));

  it.each([
    [
      'metacharacter',
      'linux',
      'host=8.8.8.8%3B%20cat%20/etc/passwd',
      'sh',
      ['-c', 'ping -c 1 8.8.8.8; cat /etc/passwd'],
      'cmdi.sink_shell',
    ],
    ['subshell in double quotes', 'linux', 'f=%24(id)', 'bash', ['-c', 'echo "$(id)"'], 'cmdi.sink_shell'],
    ['quote breakout', 'linux', 'f=x%27%3Bid%3B%27', 'sh', ['-c', "echo 'x';id;''"], 'cmdi.sink_shell'],
    ['single-quoted', 'linux', 'f=a%3Bb', 'sh', ['-c', "echo 'a;b'"], undefined],
    ['arguments without shell', 'linux', 'host=8.8.8.8%3Bid', 'ping', ['-c', '1', '8.8.8.8;id'], undefined],
    ['binary', 'linux', 'bin=/bin/sh%20', '/bin/sh ', [], 'cmdi.sink_binary'],
    [
      'option',
      'linux',
      'name=--output%3D/etc/cron.d/x',
      'curl',
      ['--output=/etc/cron.d/x', 'https://x'],
      'cmdi.sink_argument',
    ],
    ['negative number', 'linux', 'n=-5', 'seq', ['-5', '5'], undefined],
    ['cmd.exe', 'linux', 'd=x%26whoami', 'cmd.exe', ['/c', 'dir x&whoami'], 'cmdi.sink_shell'],
    [
      'ampersand',
      'win32',
      'f=a.txt%20%26%20whoami',
      'C:\\Windows\\System32\\cmd.exe',
      ['/c', 'type a.txt & whoami'],
      'cmdi.sink_shell',
    ],
    ['pipe', 'win32', 'f=a%7Cb', 'cmd', ['/C', 'type a|b'], 'cmdi.sink_shell'],
    ['caret', 'win32', 'f=a%5Eb', 'cmd.exe', ['/c', 'echo a^b'], 'cmdi.sink_shell'],
    ['variable', 'win32', 'f=%25USERPROFILE%25', 'cmd.exe', ['/c', 'type "%USERPROFILE%"'], 'cmdi.sink_shell'],
    ['redirect', 'win32', 'f=x%3Eout.txt', 'cmd.exe', ['/c', 'echo x>out.txt'], 'cmdi.sink_shell'],
    [
      'cmd quote breakout',
      'win32',
      'f=a%22%20%26%20whoami%20%22',
      'cmd.exe',
      ['/c', 'type "a" & whoami ""'],
      'cmdi.sink_shell',
    ],
    ['quoted ampersand', 'win32', 'f=a%20%26%20b.txt', 'cmd.exe', ['/c', 'type "a & b.txt"'], undefined],
    ['semicolon', 'win32', 'f=a%3Bb.txt', 'cmd.exe', ['/c', 'type a;b.txt'], undefined],
    ['dollar and backtick', 'win32', 'f=%24(id)%60x%60', 'cmd.exe', ['/c', 'echo $(id)`x`'], undefined],
    ['caret of the script', 'win32', 'f=a%26b', 'cmd.exe', ['/c', 'echo pre^ a&b'], 'cmdi.sink_shell'],
    ['batch file', 'win32', 'f=x%26whoami', 'C:\\scripts\\run.bat', ['x&whoami'], 'cmdi.sink_shell'],
    ['quoted batch argument', 'win32', 'f=x%26whoami', 'run.cmd', ['"x&whoami"'], undefined],
    ['POSIX shell', 'win32', 'f=a%3Bid', 'sh', ['-c', 'echo a;id'], 'cmdi.sink_shell'],
    ['batch file', 'linux', 'f=x%26whoami', 'run.bat', ['x&whoami'], undefined],
    ['cmd', 'linux', 'f=a%3Bb', 'cmd', ['/c', 'type a;b'], 'cmdi.sink_shell'],
  ])('%s on %s', (_name, os, query, command, args, rule) => {
    Object.defineProperty(process, 'platform', { ...platform, value: os });
    expect(ruleOf(() => withInputs(blocking, query, () => rasp.checkCommand(command, args)))).toBe(rule);
  });

  it('checks the child_process wrappers', async () => {
    withInputs(blocking, 'x=a%26%26whoami', () => {
      expect(ruleOf(() => rasp.exec('echo a&&whoami'))).toBe('cmdi.sink_shell');
      expect(ruleOf(() => rasp.spawn('echo', ['a&&whoami'], { shell: true }))).toBe('cmdi.sink_shell');
      expect(ruleOf(() => rasp.execFile('echo', ['a&&whoami'], { shell: true }))).toBe('cmdi.sink_shell');
    });
    const stdout = await new Promise(resolve => {
      withInputs(blocking, 'x=a%26%26b', () => {
        rasp.execFile(process.execPath, ['-p', '"a&&b"'], {}, (_error, out) => resolve(out.trim()));
      });
    });
    expect(stdout).toBe('a&&b');
  });
});

describe('allowlisted inputs', () => {
  const agent = new RaspAgent({ mode: 'block', allowlist: [{ param: 'query:ok', includeSinks: true }] });

  it.each<[name: string, allowed: string, evil: string, call: () => unknown]>([
    ['sql', '1 or 1=1', '2 or 2=2', () => rasp.checkSql('SELECT * FROM t WHERE a = 1 or 1=1 AND b = 2 or 2=2')],
    ['shell', 'a;id', 'b;id', () => rasp.checkCommand('sh', ['-c', 'echo a;id b;id'])],
    ['argument', '--a', '--b=c', () => rasp.checkCommand('curl', ['--a', '--b=c'])],
    ['path', '../../long/', '../etc', () => rasp.checkPath('/srv', '../../long/../etc')],
    ['url', 'http://127.0.0.1:1/', '127.0.0.1', () => rasp.checkUrl('http://127.0.0.1:1/')],
  ])('do not hide another input: %s', (_name, allowed, evil, call) => {
    const ok = `ok=${encodeURIComponent(allowed)}`;
    const error = withInputs(agent, `${ok}&evil=${encodeURIComponent(evil)}`, () => {
      try {
        return call();
      } catch (e) {
        return e;
      }
    });
    expect(rasp.getBlockedDetection(error)?.param).toBe('evil');
    expect(ruleOf(() => withInputs(agent, ok, call))).toBeUndefined();
  });
});

describe('files', () => {
  let root: string;
  let base: string;

  beforeAll(() => {
    root = mkdtempSync(path.join(tmpdir(), 'rasp-'));
    base = mkdtempSync(path.join(root, 'base-'));
    writeFileSync(path.join(base, 'ok.txt'), 'hi');
    writeFileSync(path.join(root, 'secret.txt'), 'secret');
  });
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it('detects paths that leave the base directory', async () => {
    await withInputs(blocking, 'name=..%2F..%2Fetc%2Fpasswd&ok=ok.txt', async () => {
      await expect(rasp.readFile(base, 'ok.txt', 'utf8')).resolves.toBe('hi');
      const error = await rasp.open(base, '../../etc/passwd').catch(e => e);
      expect(rasp.getBlockedDetection(error)).toMatchObject({ rule: 'traversal.sink_escape', param: 'name' });

      expect(rasp.checkPath(base, 'sub/../ok.txt')).toBe(path.join(base, 'ok.txt'));
      expect(rasp.checkPath(base, '/etc/passwd')).toBe(path.join(base, 'etc', 'passwd'));
      expect(rasp.checkPath(base, '..file')).toBe(path.join(base, '..file'));
      expect(ruleOf(() => rasp.checkPath(base, 'ok.txt\0.png'))).toBe('traversal.sink_null_byte');
      expect(ruleOf(() => rasp.checkPath('', 'a/../../etc/passwd'))).toBe('traversal.sink_escape');
      expect(ruleOf(() => rasp.checkPath('', '../own/file'))).toBeUndefined();
    });
  });

  it('monitors with the default agent outside a request', () => {
    expect(rasp.checkPath(base, '../outside')).toBe(path.join(root, 'outside'));
  });

  it('never opens files outside the base directory', async () => {
    const error = await rasp.readFile(base, '../secret.txt').catch(e => e);
    expect(error).toMatchObject({ code: 'EACCES' });
  });

  it('creates files', async () => {
    const file = await rasp.open(base, 'new.txt', 'w');
    await file.writeFile('new');
    await file.close();
    await expect(rasp.readFile(base, 'new.txt', 'utf8')).resolves.toBe('new');
  });

  it('does not follow links out of the base directory', async ({ skip }) => {
    try {
      // A junction does not need privileges on Windows.
      symlinkSync(root, path.join(base, 'link'), 'junction');
    } catch {
      skip();
    }
    await expect(rasp.readFile(base, 'link/secret.txt')).rejects.toMatchObject({ code: 'EACCES' });
  });
});

describe('outbound requests', () => {
  /** Resolves every name to a loopback address, like a name that an attacker controls. */
  const toLoopback = vi.fn((_host: string, options: { all?: boolean }, callback: (...args: any[]) => void) =>
    options.all ? callback(null, [{ address: '127.0.0.1', family: 4 }]) : callback(null, '127.0.0.1', 4),
  );

  function get(url: string, options: Parameters<typeof rasp.httpRequest>[1] = {}): Promise<string> {
    return new Promise((resolve, reject) => {
      const request = rasp.httpRequest(url, options, response => {
        let body = '';
        response.on('data', chunk => (body += chunk)).on('end', () => resolve(body));
      });
      request.on('error', reject).end();
    });
  }

  it.each([
    ['http://127.0.0.1:1/x', 'ssrf.sink_internal'],
    ['http://localhost/x', 'ssrf.sink_internal'],
    ['http://[::1]/x', 'ssrf.sink_internal'],
    ['http://0x7f000001/x', 'ssrf.sink_internal'],
    ['http://169.254.169.254/latest', 'ssrf.sink_metadata'],
    ['http://metadata.google.internal/x', 'ssrf.sink_metadata'],
    ['https://example.com/x', undefined],
  ])('checkUrl %s', (url, rule) => {
    withInputs(blocking, `u=${encodeURIComponent(url)}`, () => {
      expect(ruleOf(() => rasp.checkUrl(url))).toBe(rule);
      expect(ruleOf(() => rasp.checkUrl(new URL(url)))).toBe(rule);
    });
  });

  it("allows the application's own internal calls, unless the policy is always", async () => {
    const url = await listen((_req, res) => res.end('secret'));
    await withInputs(blocking, 'q=hello%20world', async () => {
      await expect(get(url)).resolves.toBe('secret');
      await expect((await rasp.fetch(url)).text()).resolves.toBe('secret');
    });
    const always = new RaspAgent({ mode: 'block', ssrf: 'always' });
    await withInputs(always, 'q=hello%20world', async () => {
      expect(ruleOf(() => rasp.httpRequest(url))).toBe('ssrf.sink_internal');
      await expect(ruleOfAsync(rasp.fetch(url))).resolves.toBe('ssrf.sink_internal');
    });
  });

  it('checks the resolved address when it connects', async () => {
    const handler = vi.fn((_req, res) => res.end('secret'));
    const { port } = new URL(await listen(handler));
    const url = `http://internal.example:${port}/x`;
    await withInputs(blocking, `url=${encodeURIComponent(url)}`, async () => {
      await expect(ruleOfAsync(get(url, { lookup: toLoopback as any }))).resolves.toBe('ssrf.sink_internal');
    });
    expect(handler).not.toHaveBeenCalled();
    await withInputs(blocking, 'q=hello%20world', async () => {
      await expect(get(url, { lookup: toLoopback as any })).resolves.toBe('secret');
    });
  });

  it('checks the addresses of a custom agent with lookup', async () => {
    const { port } = new URL(await listen((_req, res) => res.end('secret')));
    // `localhost.` resolves without network access.
    const url = `http://localhost:${port}/`;
    const error = await withInputs(
      blocking,
      `url=${encodeURIComponent(url)}`,
      () =>
        new Promise(resolve => {
          http.get(url, { agent: new http.Agent({ lookup: rasp.lookup } as http.AgentOptions) }).on('error', resolve);
        }),
    );
    expect(rasp.getBlockedDetection(error)?.rule).toBe('ssrf.sink_internal');
  });

  describe('fetch redirects', () => {
    // The first URL has to look public, so the test replaces the global fetch for it.
    const first = 'http://192.0.2.10/start';
    afterEach(() => vi.unstubAllGlobals());

    function stubRedirect(location: string): ReturnType<typeof vi.fn> {
      const stub = vi
        .fn()
        .mockResolvedValueOnce(new Response(null, { status: 302, headers: { location } }))
        .mockResolvedValueOnce(new Response('done'));
      vi.stubGlobal('fetch', stub);
      return stub;
    }

    it('blocks a redirect to an internal address', async () => {
      const stub = stubRedirect('http://169.254.169.254/latest');
      const result = withInputs(blocking, `u=${first}`, () => ruleOfAsync(rasp.fetch(first)));
      await expect(result).resolves.toBe('ssrf.sink_metadata');
      expect(stub).toHaveBeenCalledTimes(1);
    });

    it('follows other redirects without leaking credentials', async () => {
      const stub = stubRedirect('http://192.0.2.11/next');
      const init = { method: 'POST', body: 'x', headers: { authorization: 'secret', accept: 'text/plain' } };
      const response = await withInputs(blocking, `u=${first}`, () => rasp.fetch(first, init));
      await expect(response.text()).resolves.toBe('done');
      expect(response.redirected).toBe(true);
      const [url, next] = stub.mock.calls[1]!;
      expect(String(url)).toBe('http://192.0.2.11/next');
      expect(next).toMatchObject({ method: 'GET', body: undefined });
      expect([...next.headers.keys()]).toEqual(['accept']);
    });
  });
});
