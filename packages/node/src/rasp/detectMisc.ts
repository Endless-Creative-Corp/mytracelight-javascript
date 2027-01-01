import { containsAny, findAny, findEach, isBoundaryBefore, isDigitAt, isIdentAt, isOneOfAt } from './chars';
import { classifyHost, hostOfUrl } from './ip';
import type { Match } from './types';

const SENSITIVE_FILES = [
  'etc/passwd',
  'etc/shadow',
  'etc/group',
  'etc/hosts',
  'proc/self/environ',
  'proc/self/cmdline',
  'proc/self/maps',
  'windows/win.ini',
  'windows/system32/',
  'boot.ini',
  '.ssh/id_rsa',
  '.ssh/id_ed25519',
  '.ssh/id_ecdsa',
  '.ssh/authorized_keys',
  '.aws/credentials',
  '.git/config',
  'web-inf/web.xml',
  '.htpasswd',
];

function withForwardSlashes(t: string): string {
  return t.replace(/\\/g, '/');
}

export function detectSensitiveFile(t: string): Match | undefined {
  const u = withForwardSlashes(t);
  for (const file of SENSITIVE_FILES) {
    const match = findEach<Match>(u, file, i => {
      const end = i + file.length;
      if (!file.endsWith('/') && isIdentAt(u, end)) {
        return undefined;
      }
      const p = u[i - 1] === '/' ? i - 1 : i;
      return p === 0 || isOneOfAt(u, p - 1, '/=: \n.') ? [i, end] : undefined;
    });
    if (match) {
      return match;
    }
  }
  return undefined;
}

export function detectDeepTraversal(t: string): Match | undefined {
  return findAny(withForwardSlashes(t), ['../../../', '..;/..;/']);
}

export function detectNullByte(t: string): Match | undefined {
  return findAny(t, ['\0']);
}

const METADATA_HOSTS = [
  '169.254.169.254',
  '169.254.170.2',
  'metadata.google.internal',
  '100.100.100.200',
  'fd00:ec2::254',
  '2852039166',
  '0xa9fea9fe',
  '0251.0376.0251.0376',
  'instance-data.ec2.internal',
];

export function detectCloudMetadata(t: string): Match | undefined {
  for (const host of METADATA_HOSTS) {
    const match = findEach<Match>(t, host, i => {
      const end = i + host.length;
      return isDigitAt(t, i - 1) || isDigitAt(t, end) ? undefined : [i, end];
    });
    if (match) {
      return match;
    }
  }
  return undefined;
}

/** Fires when the whole value is a URL whose host is loopback, private, link-local or local. */
export function detectInternalTarget(t: string): Match | undefined {
  const url = hostOfUrl(t);
  return url && classifyHost(url.host) ? [0, url.end] : undefined;
}

const DANGEROUS_SCHEMES = [
  'gopher://',
  'dict://',
  'tftp://',
  'file://',
  'jar:http',
  'jar:file',
  'netdoc:',
  'ldap://',
  'ldaps://',
  'rmi://',
  'expect://',
  'phar://',
];

export function detectDangerousScheme(t: string): Match | undefined {
  for (const scheme of DANGEROUS_SCHEMES) {
    const i = t.indexOf(scheme);
    if (i >= 0 && isBoundaryBefore(t, i)) {
      return [i, i + scheme.length];
    }
  }
  return undefined;
}

function lookupValue(inner: string): string | undefined {
  if (inner.startsWith('lower:') || inner.startsWith('upper:')) {
    return inner.slice(6);
  }
  if (inner.startsWith("date:'") && inner.endsWith("'") && inner.length > 7) {
    return inner.slice(6, -1);
  }
  const i = inner.indexOf(':-');
  return i >= 0 ? inner.slice(i + 2) : undefined;
}

const MAX_LOOKUP_PASSES = 6;

/**
 * Folds Log4j lookups that only produce text (`${lower:j}`, `${::-n}`, `${env:X:-d}`), so that an obfuscated
 * `${jndi:` appears verbatim.
 */
export function resolveLookups(text: string): string {
  let t = text;
  for (let pass = 0; pass < MAX_LOOKUP_PASSES; pass++) {
    const resolved = t.replace(/\$\{([^{}$]*)\}/g, (lookup, inner: string) => lookupValue(inner) ?? lookup);
    if (resolved === t) {
      break;
    }
    t = resolved;
  }
  return t;
}

/** Finds `7*7`, `7 * '7'`: the canonical template probe. */
function hasArithmetic(s: string): boolean {
  return !!findEach(s, '*', i => {
    let p = i - 1;
    while (isOneOfAt(s, p, ' \'"')) {
      p--;
    }
    let q = i + 1;
    while (isOneOfAt(s, q, ' \'"')) {
      q++;
    }
    return (isDigitAt(s, p) && isDigitAt(s, q)) || undefined;
  });
}

const JINJA_KEYS = [
  '__',
  'config',
  'self.',
  'request.',
  'lipsum',
  'cycler',
  'joiner',
  'namespace',
  '.constructor',
  '|attr',
  'getattr',
  'popen',
  'subprocess',
  '_self.env',
  'registerundefinedfiltercallback',
  'range.constructor',
];
const EXPRESSION_KEYS = [
  't(java',
  'java.lang',
  'runtime',
  'getclass',
  'forname',
  'processbuilder',
  'new java',
  '@java',
  'freemarker',
];
const ERB_KEYS = ['system', '`', 'exec', 'eval', 'popen', 'file.read', 'io.', 'runtime', '%x'];

const TEMPLATE_DELIMITERS: Array<[open: string, close: string, maxLength: number, keys: string[]]> = [
  ['{{', '}}', 120, JINJA_KEYS],
  ['{%', '%}', 120, JINJA_KEYS],
  ['${', '}', 120, EXPRESSION_KEYS],
  ['#{', '}', 120, EXPRESSION_KEYS],
  ['*{', '}', 120, EXPRESSION_KEYS],
  ['<%', '%>', 200, ERB_KEYS],
];

export function detectTemplateExpression(t: string): Match | undefined {
  for (const [open, close, maxLength, keys] of TEMPLATE_DELIMITERS) {
    const match = findEach<Match>(t, open, i => {
      const start = i + open.length;
      // Only look for the delimiter in the allowed length: many unclosed expressions must not cost quadratic time.
      const body = t.slice(start, start + maxLength + close.length);
      const k = body.indexOf(close);
      if (k < 0) {
        return undefined;
      }
      const inner = body.slice(0, k);
      if (open === '${' && inner.trimStart().startsWith('jndi')) {
        return undefined;
      }
      return hasArithmetic(inner) || containsAny(inner, keys) ? [i, start + k + close.length] : undefined;
    });
    if (match) {
      return match;
    }
  }
  return findAny(t, ['freemarker.template.utility.execute', '?new(']);
}

const MAX_ENTITY_LENGTH = 400;

export function detectXxe(t: string): Match | undefined {
  return findEach(t, '<!entity', i => {
    const declaration = t.slice(i, i + MAX_ENTITY_LENGTH).split('>', 1)[0] ?? '';
    const match = findAny(declaration, [' system', ' public']);
    return match && [i, i + match[1]];
  });
}

const SCANNER_AGENTS = [
  'sqlmap',
  'nikto',
  'nmap scripting engine',
  'masscan',
  'zgrab',
  'nuclei',
  'wpscan',
  'acunetix',
  'netsparker',
  'dirbuster',
  'gobuster',
  'feroxbuster',
  'fuzz faster u fool',
  'openvas',
  'w3af',
  'arachni',
  'jaeles',
  'commix',
  'xsstrike',
  'wfuzz',
  'whatweb',
  'havij',
  'appscan',
  'burpcollaborator',
  'dirsearch',
  'nessus',
  'qualys',
  'skipfish',
];

export function detectScanner(t: string): Match | undefined {
  return findAny(t, SCANNER_AGENTS);
}

export function detectJndi(t: string): Match | undefined {
  return findAny(t, ['${jndi:']);
}
