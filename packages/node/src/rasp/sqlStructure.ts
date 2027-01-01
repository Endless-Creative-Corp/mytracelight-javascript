// A request input that appears in a statement must stay inside one token (a string literal, a number, an identifier).
// When it spans several tokens and one of them is an operator, a comment, a broken string literal or a dangerous
// keyword, the input changed the structure of the statement: SQL injection. This is far more precise than matching
// patterns in the request.

type TokenKind = 'space' | 'comment' | 'string' | 'number' | 'identifier' | 'param' | 'punctuation';

interface Token {
  kind: TokenKind;
  start: number;
  end: number;
}

const DANGEROUS_WORDS = new Set(
  (
    'or and xor not union select insert update delete drop truncate alter create exec execute sleep pg_sleep benchmark ' +
    'waitfor delay having from where into load_file outfile dumpfile information_schema case when then if like rlike ' +
    'regexp is null true false declare shutdown grant revoke limit offset procedure call handler set'
  ).split(' '),
);

function endOfQuoted(q: string, start: number): number {
  const quote = q[start];
  let i = start + 1;
  while (i < q.length) {
    if ((q[i] === '\\' && quote !== '`') || (q[i] === quote && q[i + 1] === quote)) {
      i += 2;
    } else if (q[i] === quote) {
      return i + 1;
    } else {
      i++;
    }
  }
  return q.length;
}

function endAfter(q: string, needle: string, from: number): number {
  const i = q.indexOf(needle, from);
  return i < 0 ? q.length : i + needle.length;
}

// Sticky, each with a single repetition: linear in the length of the token.
const SPACE = /[ \t\n\r\f]+/y;
const DOLLAR_PARAM = /\$[0-9]+/y;
const DOLLAR_TAG = /\$[a-zA-Z0-9_]*\$/y;
const NAMED_PARAM = /[:@][a-zA-Z0-9_]+/y;
const NUMBER = /(?:[0-9]|\.[0-9])[a-zA-Z0-9.]*/y;
const IDENTIFIER = /[a-zA-Z0-9_\u0080-\uffff][a-zA-Z0-9_$\u0080-\uffff]*/y;

function endOfMatch(regex: RegExp, q: string, i: number): number {
  regex.lastIndex = i;
  return regex.test(q) ? regex.lastIndex : 0;
}

function nextToken(q: string, i: number): [kind: TokenKind, end: number] {
  const c = q[i];
  if (c === '#' || (c === '-' && q[i + 1] === '-')) {
    const newline = q.indexOf('\n', i);
    return ['comment', newline < 0 ? q.length : newline];
  }
  if (c === '/' && q[i + 1] === '*') {
    return ['comment', endAfter(q, '*/', i + 2)];
  }
  if (c === "'" || c === '"' || c === '`') {
    return ['string', endOfQuoted(q, i)];
  }
  if (c === '?') {
    return ['param', i + 1];
  }
  if (c === '$') {
    const param = endOfMatch(DOLLAR_PARAM, q, i);
    if (param) {
      return ['param', param];
    }
    const tagEnd = endOfMatch(DOLLAR_TAG, q, i);
    return tagEnd ? ['string', endAfter(q, q.slice(i, tagEnd), tagEnd)] : ['punctuation', i + 1];
  }
  const param = c === ':' && q[i - 1] === ':' ? 0 : endOfMatch(NAMED_PARAM, q, i);
  if (param) {
    return ['param', param];
  }
  const candidates: Array<[TokenKind, RegExp]> = [
    ['space', SPACE],
    ['number', NUMBER],
    ['identifier', IDENTIFIER],
  ];
  for (const [kind, regex] of candidates) {
    const end = endOfMatch(regex, q, i);
    if (end) {
      return [kind, end];
    }
  }
  return ['punctuation', i + 1];
}

function tokenize(query: string): Token[] {
  const tokens: Token[] = [];
  for (let start = 0; start < query.length;) {
    const [kind, end] = nextToken(query, start);
    tokens.push({ kind, start, end });
    start = end;
  }
  return tokens;
}

/** A SQL statement, tokenized once for all the inputs that are checked against it. */
export class SqlStatement {
  private _tokens: Token[] | undefined;

  public constructor(public readonly text: string) {}

  /** Whether the input at `[start, end)` crosses token boundaries in a way that changes the statement. */
  public isInjected(start: number, end: number): boolean {
    const tokens = (this._tokens ??= tokenize(this.text));
    let low = 0;
    let high = tokens.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if ((tokens[middle]?.end ?? Infinity) > start) {
        high = middle;
      } else {
        low = middle + 1;
      }
    }
    const first = tokens[low];
    if (!first || first.end >= end) {
      return false;
    }
    for (let i = low; i < tokens.length; i++) {
      const token = tokens[i];
      if (!token || token.start >= end) {
        break;
      }
      if (this._isDangerous(token, start, end)) {
        return true;
      }
    }
    return false;
  }

  private _isDangerous(token: Token, start: number, end: number): boolean {
    switch (token.kind) {
      case 'comment':
      case 'param':
        return true;
      case 'string':
        return token.start < start || token.end > end;
      case 'punctuation':
        return !',.'.includes(this.text.charAt(token.start));
      case 'identifier':
        return DANGEROUS_WORDS.has(this.text.slice(token.start, token.end).toLowerCase());
      default:
        return false;
    }
  }
}
