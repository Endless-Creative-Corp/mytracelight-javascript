import {
  findAny,
  findEach,
  isIdentAt,
  isLetterAt,
  isOneOfAt,
  isWordAt,
  prefixLengthAt,
  skipSpace,
  skipWhile,
} from './chars';
import type { Match } from './types';

export function detectXssScript(t: string): Match | undefined {
  return findEach(t, '<', i => {
    let j = skipSpace(t, i + 1);
    if (t[j] === '/') {
      j = skipSpace(t, j + 1);
    }
    return t.startsWith('script', j) && !isLetterAt(t, j + 6) ? [i, j + 6] : undefined;
  });
}

const MAX_TAG_LENGTH = 1024;
const MAX_HANDLER_LENGTH = 32;

export function detectXssHandler(t: string): Match | undefined {
  // Attributes before this position were checked for an earlier unclosed tag.
  let checkedTo = 0;
  return findEach(t, '<', i => {
    if (!isLetterAt(t, i + 1)) {
      return undefined;
    }
    const attributes = skipWhile(t, i + 1, (s, k) => isIdentAt(s, k) || s[k] === '-' || s[k] === ':');
    // The search for '>' is bounded too, so that many unclosed tags do not cost quadratic time.
    const tag = t.slice(attributes, attributes + MAX_TAG_LENGTH);
    const close = tag.indexOf('>');
    const end = attributes + (close >= 0 ? close : tag.length);
    const from = Math.max(checkedTo - attributes, 0);
    checkedTo = Math.max(checkedTo, end - MAX_HANDLER_LENGTH);
    for (let k = tag.indexOf('on', from); k >= 0 && attributes + k + 2 < end; k = tag.indexOf('on', k + 1)) {
      const name = attributes + k;
      if (!isOneOfAt(t, name - 1, ' /"\'\n\t')) {
        continue;
      }
      const nameEnd = Math.min(skipWhile(t, name + 2, isLetterAt), end);
      const nameLength = nameEnd - (name + 2);
      const q = skipSpace(t, nameEnd);
      if (nameLength >= 3 && nameLength <= 24 && q < end && t[q] === '=') {
        return [i, q + 1];
      }
    }
    return undefined;
  });
}

const JS_CALLS = [
  'alert',
  'prompt',
  'confirm',
  'eval',
  'fetch',
  'document.',
  'window.',
  'top.',
  'this.',
  'self.',
  'parent.',
  'location',
  'atob',
  'import(',
  'settimeout',
  'setinterval',
  '[',
  '(',
  "'",
  '"',
  '`',
  '/',
  'void',
];

export function detectXssJsUri(t: string): Match | undefined {
  const iframe = t.indexOf('<iframe');
  return (
    findEach<Match>(t, 'javascript', i => {
      const j = skipSpace(t, i + 10);
      const k = skipSpace(t, j + 1);
      const n = t[j] === ':' ? prefixLengthAt(t, k, JS_CALLS) : 0;
      return n ? [i, k + n] : undefined;
    }) ??
    findEach<Match>(t, 'vbscript', i => {
      const j = skipSpace(t, i + 8);
      return t[j] === ':' ? [i, j + 1] : undefined;
    }) ??
    findEach<Match>(t, 'srcdoc', i => {
      const j = skipSpace(t, i + 6);
      return t[j] === '=' && iframe >= 0 && iframe < i ? [i, j + 1] : undefined;
    })
  );
}

export function detectXssDom(t: string): Match | undefined {
  return (
    findEach<Match>(t, 'document', i => {
      const j = skipSpace(t, i + 8);
      if (t[j] !== '.') {
        return undefined;
      }
      const k = skipSpace(t, j + 1);
      if (isWordAt(t, k, 'cookie') || isWordAt(t, k, 'domain')) {
        return [i, k + 6];
      }
      const m = skipSpace(t, k + 5);
      return t.startsWith('write', k) && t[m] === '(' ? [i, m + 1] : undefined;
    }) ??
    findEach<Match>(t, 'fromcharcode', i => {
      const j = skipSpace(t, i + 12);
      let p = i - 1;
      while (t[p] === ' ') {
        p--;
      }
      return t[j] === '(' && t[p] === '.' ? [i, j + 1] : undefined;
    })
  );
}

export function detectXssDataUri(t: string): Match | undefined {
  return findAny(t, ['data:text/html', 'data:image/svg+xml', 'data:application/x-javascript']);
}
