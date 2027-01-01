/**
 * Whether a value is made only of letters, digits, `_` and `-`: no rule can match it and it cannot change the structure
 * of a SQL statement, a shell command or a path, so it is neither scanned nor kept as a request input.
 */
export function isPlain(s: string): boolean {
  return !/[^a-zA-Z0-9_-]/.test(s);
}

/** Decodes `%XX` (as UTF-8) and `%uXXXX`. Malformed sequences are kept. With `plus`, `+` is a space. */
export function percentDecode(s: string, plus: boolean = false): string {
  const t = plus ? s.replace(/\+/g, ' ') : s;
  if (!t.includes('%')) {
    return t;
  }
  return t.replace(/%u([0-9a-f]{4})|(?:%[0-9a-f]{2})+/gi, (sequence, codeUnit: string | undefined) =>
    codeUnit
      ? String.fromCharCode(parseInt(codeUnit, 16))
      : Buffer.from(sequence.replace(/%/g, ''), 'hex').toString('utf8'),
  );
}

const NAMED_ENTITIES = new Map([
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['amp', '&'],
  ['nbsp', ' '],
  ['colon', ':'],
  ['sol', '/'],
  ['bsol', '\\'],
  ['lpar', '('],
  ['rpar', ')'],
  ['semi', ';'],
  ['tab', '\t'],
  ['newline', '\n'],
  ['lsqb', '['],
  ['rsqb', ']'],
  ['lbrace', '{'],
  ['rbrace', '}'],
  ['dollar', '$'],
  ['period', '.'],
  ['equals', '='],
  ['num', '#'],
  ['excl', '!'],
  ['grave', '`'],
  ['vert', '|'],
  ['ast', '*'],
]);

// Sticky and with bounded repetitions: each attempt costs a constant at most.
const ENTITY = /&(?:#x([0-9a-f]{1,8})|#([0-9]{1,8})|([a-z]{2,8})(?=;));?/iy;
const ESCAPE = /\\(?:u([0-9a-f]{4})|x([0-9a-f]{2}))/iy;

type Decoded = [char: string, length: number];

function matchAt(regex: RegExp, s: string, i: number): RegExpExecArray | null {
  regex.lastIndex = i;
  return regex.exec(s);
}

function decodeEntity(s: string, i: number): Decoded | undefined {
  const match = matchAt(ENTITY, s, i);
  if (!match) {
    return undefined;
  }
  const [entity, hex, decimal, name] = match;
  if (name) {
    const char = NAMED_ENTITIES.get(name.toLowerCase());
    return char ? [char, entity.length] : undefined;
  }
  const codePoint = hex ? parseInt(hex, 16) : Number(decimal);
  return codePoint <= 0x10ffff ? [String.fromCodePoint(codePoint), entity.length] : undefined;
}

function decodeEscape(s: string, i: number): Decoded | undefined {
  const match = matchAt(ESCAPE, s, i);
  return match ? [String.fromCharCode(parseInt(match[1] || match[2] || '', 16)), match[0].length] : undefined;
}

/** Folds fullwidth ASCII, Unicode spaces and line separators, and drops zero-width characters. */
function foldChar(char: string): string {
  const c = char.charCodeAt(0);
  if (c < 0x80) {
    return char;
  }
  if (c >= 0xff01 && c <= 0xff5e) {
    return String.fromCharCode(c - 0xfee0);
  }
  if (c === 0x2028 || c === 0x2029 || c === 0x85) {
    return '\n';
  }
  if (c === 0xa0 || (c >= 0x2000 && c <= 0x2003) || c === 0x2009 || c === 0x200a || c === 0x3000) {
    return ' ';
  }
  return c === 0x200b || c === 0xfeff ? '' : char;
}

/** Decodes the token at `i` and returns its text and length. An unclosed comment hides the rest. */
function decodeToken(s: string, i: number): Decoded {
  const char = s.charAt(i);
  if (char === '\\') {
    return decodeEscape(s, i) ?? [char, 1];
  }
  if (char === '&') {
    return decodeEntity(s, i) ?? [char, 1];
  }
  if (char === '*' && s[i + 1] === '/') {
    return [' ', 2];
  }
  if (char === '/' && s[i + 1] === '*') {
    if (s[i + 2] === '!') {
      // MySQL executable comment: drop the markers and the version, keep the content.
      let end = i + 3;
      while (s.charCodeAt(end) >= 48 && s.charCodeAt(end) <= 57) {
        end++;
      }
      return [' ', end - i];
    }
    const close = s.indexOf('*/', i + 2);
    return [' ', (close < 0 ? s.length : close + 2) - i];
  }
  return [char, 1];
}

const NEEDS_CANONICAL_FORM = /[\\&\t\n\v\f\r\u0080-\uffff]| {2}|\/\*|\*\//;

function canonicalize(s: string): string {
  if (!NEEDS_CANONICAL_FORM.test(s)) {
    return s.toLowerCase();
  }
  let out = '';
  let space = '';
  for (let i = 0; i < s.length;) {
    const [decoded, length] = decodeToken(s, i);
    i += length;
    const char = foldChar(decoded);
    if (char === '\n' || char === '\r') {
      space = '\n';
    } else if (char === ' ' || char === '\t' || char === '\f' || char === '\v') {
      space ||= ' ';
    } else if (char) {
      out += space + (char >= 'A' && char <= 'Z' ? char.toLowerCase() : char);
      space = '';
    }
  }
  return out + space;
}

/**
 * Returns the canonical form of a value: percent-decoded twice (double encoding), JavaScript escapes and HTML entities
 * decoded, fullwidth forms folded to ASCII, ASCII lowercased, SQL comments replaced by a space (MySQL executable
 * comments keep their content) and whitespace runs collapsed to one space or newline.
 */
export function normalize(s: string): string {
  return canonicalize(percentDecode(percentDecode(s)));
}

// Replaces the delimiters of a comment. No rule skips the control character, so none can match across it: a quote before
// the comment and its text do not belong together.
const COMMENT_MARK = ' \x1f ';

/**
 * Keeps the content of comments and marks where they were. Empty comments become a space; MySQL executable comments are
 * left to `canonicalize`.
 */
function markComments(s: string): string {
  return s.replace(/\/\*(?!!)([^]*?)(?:\*\/|$)/g, (_comment, content: string) =>
    content.trim() ? COMMENT_MARK + content.replace(/\/\*/g, COMMENT_MARK) + COMMENT_MARK : ' ',
  );
}

/**
 * Returns the texts that the rules run on: the canonical form and, when comments have content, the same with that
 * content, because a comment could hide a payload from the rules.
 */
export function normalizedForms(s: string): string[] {
  const decoded = percentDecode(percentDecode(s));
  const forms = [canonicalize(decoded)];
  if (decoded.includes('/*')) {
    forms.push(canonicalize(markComments(decoded)));
  }
  return forms[0] === forms[1] ? forms.slice(1) : forms;
}
