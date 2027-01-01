import {
  findAny,
  findEach,
  isBoundaryBefore,
  isDigitAt,
  isIdentAt,
  isLetterAt,
  isOneOfAt,
  isWordAt,
  prefixLengthAt,
  skipSpace,
  skipSpaceAndParens,
  skipWhile,
  wordLengthAt,
} from './chars';
import type { Match } from './types';

export function detectSqliUnion(t: string): Match | undefined {
  return findEach(t, 'union', i => {
    if (!isBoundaryBefore(t, i)) {
      return undefined;
    }
    let j = skipSpaceAndParens(t, i + 5);
    if (j === i + 5) {
      return undefined;
    }
    j = skipSpaceAndParens(t, j + wordLengthAt(t, j, ['all', 'distinct']));
    return isWordAt(t, j, 'select') ? [i, j + 6] : undefined;
  });
}

type Operand = { end: number; kind: 'string' | 'number' | 'identifier' };

const MAX_LITERAL = 24;
const MAX_IDENTIFIER = 30;

/** Parses a quoted string (possibly left open at the end of input), a number or an identifier. */
function parseOperand(t: string, i: number): Operand | undefined {
  const quote = t[i];
  if (quote === "'" || quote === '"') {
    for (let k = i + 1; k < t.length && k <= i + MAX_LITERAL; k++) {
      if (t[k] === quote) {
        return { end: k + 1, kind: 'string' };
      }
    }
    return t.length - i <= MAX_LITERAL ? { end: t.length, kind: 'string' } : undefined;
  }
  if (isDigitAt(t, i)) {
    return { end: skipWhile(t, i, isDigitAt), kind: 'number' };
  }
  if (isIdentAt(t, i)) {
    let k = i;
    while (isIdentAt(t, k) && k - i < MAX_IDENTIFIER) {
      k++;
    }
    return { end: k, kind: 'identifier' };
  }
  return undefined;
}

const COMPARATORS = ['!=', '<>', '<=', '>=', '==', '=', '<', '>'];

function unquote(s: string): string {
  const quote = s[0];
  if (quote !== "'" && quote !== '"') {
    return s;
  }
  return s.length >= 2 && s.endsWith(quote) ? s.slice(1, -1) : s.slice(1);
}

/** Parses `a <op> b` at `i` and returns where it ends when it has the shape of a tautology. */
function parseComparison(t: string, i: number, needEqual: boolean): number | undefined {
  const left = parseOperand(t, i);
  if (!left) {
    return undefined;
  }
  let j = skipSpace(t, left.end);
  const operator = prefixLengthAt(t, j, COMPARATORS) || wordLengthAt(t, j, ['like']);
  if (!operator) {
    return undefined;
  }
  j = skipSpace(t, j + operator);
  const right = parseOperand(t, j);
  if (!right) {
    return undefined;
  }
  // Identifiers compared with each other are only a test when both sides are the same (`x=x`).
  const mustBeEqual = needEqual || left.kind === 'identifier' || right.kind === 'identifier';
  if (mustBeEqual && unquote(t.slice(i, left.end)) !== unquote(t.slice(j, right.end))) {
    return undefined;
  }
  return right.end;
}

export function detectSqliTautology(t: string): Match | undefined {
  for (let i = 0; i < t.length; i++) {
    if (!isOneOfAt(t, i, '\'")`')) {
      continue;
    }
    const j = skipSpace(t, i + 1);
    const operator = wordLengthAt(t, j, ['or', 'and', 'xor']) || prefixLengthAt(t, j, ['||', '&&']);
    if (operator) {
      const end = parseComparison(t, skipSpaceAndParens(t, j + operator), false);
      if (end !== undefined) {
        return [i, end];
      }
    }
  }
  // Unquoted numeric context: `1 or 1=1`, `x or true--`.
  return findEach(t, 'or', i => {
    if (!isBoundaryBefore(t, i) || !isWordAt(t, i, 'or')) {
      return undefined;
    }
    const j = skipSpace(t, i + 2);
    if (j === i + 2) {
      return undefined;
    }
    if (isWordAt(t, j, 'true')) {
      const k = skipSpace(t, j + 4);
      return k === t.length || prefixLengthAt(t, k, ['--', '#', ';']) ? [i, k] : undefined;
    }
    const end = isDigitAt(t, j) ? parseComparison(t, j, true) : undefined;
    return end === undefined ? undefined : [i, end];
  });
}

const MAX_AFTER_TERMINATOR = 16;

export function detectSqliComment(t: string): Match | undefined {
  for (let i = 1; i < t.length; i++) {
    if ((t[i] !== "'" && t[i] !== '"') || !(isIdentAt(t, i - 1) || t[i - 1] === ')')) {
      continue;
    }
    let j = i + 1;
    while (isOneOfAt(t, j, ' );')) {
      j++;
    }
    let after: number;
    if (t.startsWith('--', j) && (j + 2 === t.length || isOneOfAt(t, j + 2, ' \n-'))) {
      after = j + 2;
    } else if (t[j] === '#') {
      after = j + 1;
    } else {
      continue;
    }
    // A real terminator comments out the rest of the statement: little or nothing follows it.
    if (t.length - after <= MAX_AFTER_TERMINATOR) {
      return [i, t.length];
    }
  }
  return undefined;
}

/** End of `second` when it follows `first` (at `i`) after whitespace. */
function wordPair(t: string, i: number, first: readonly string[], second: readonly string[]): number | undefined {
  const n = wordLengthAt(t, i, first);
  const k = skipSpace(t, i + n);
  const m = n && k > i + n ? wordLengthAt(t, k, second) : 0;
  return m ? k + m : undefined;
}

function stackedStatement(t: string, j: number): number | undefined {
  if (isWordAt(t, j, 'shutdown')) {
    return j + 8;
  }
  if (isWordAt(t, j, 'exec') || isWordAt(t, j, 'execute')) {
    for (let k = skipSpace(t, j + 4); k < j + 12 && (isLetterAt(t, k) || isOneOfAt(t, k, '( ')); k++) {
      if (t.startsWith('xp_', k)) {
        return k + 3;
      }
    }
    return undefined;
  }
  if (isWordAt(t, j, 'update')) {
    const table = parseOperand(t, skipSpace(t, j + 6));
    const k = table?.kind === 'identifier' ? skipSpace(t, table.end) : 0;
    return table && k > table.end && isWordAt(t, k, 'set') ? k + 3 : undefined;
  }
  return wordPair(t, j, ['insert'], ['into']) ?? wordPair(t, j, ['delete'], ['from']);
}

export function detectSqliStacked(t: string): Match | undefined {
  for (let i = 0; i < t.length; i++) {
    if (!isOneOfAt(t, i, ';\'"')) {
      continue;
    }
    const j = skipSpace(t, i + 1);
    const end =
      wordPair(t, j, ['drop', 'truncate', 'alter'], ['table', 'database', 'schema']) ??
      (t[i] === ';' ? stackedStatement(t, j) : undefined);
    if (end !== undefined) {
      return [i, end];
    }
  }
  return undefined;
}

const TIME_CONTEXT = ['and', 'or', 'select', 'if', 'xor', 'then', 'else', 'when'];

function detectSleep(t: string, i: number): Match | undefined {
  const j = skipSpace(t, i + 5);
  const k = skipSpace(t, j + 1);
  if (t[j] !== '(' || !isDigitAt(t, k)) {
    return undefined;
  }
  if (t.slice(Math.max(i - 3, 0), i) === 'pg_') {
    return [i - 3, k + 1];
  }
  if (!isBoundaryBefore(t, i)) {
    return undefined;
  }
  let p = i - 1;
  while (isOneOfAt(t, p, ' (\n')) {
    p--;
  }
  if (p < 0 || isOneOfAt(t, p, '\'";|,=')) {
    return [i, k + 1];
  }
  let q = p;
  // Longer than any word of TIME_CONTEXT: stop instead of walking back over a long run of letters.
  while (isLetterAt(t, q) && p - q < 8) {
    q--;
  }
  return TIME_CONTEXT.includes(t.slice(q + 1, p + 1)) ? [i, k + 1] : undefined;
}

export function detectSqliTime(t: string): Match | undefined {
  return (
    findEach(t, 'sleep', i => detectSleep(t, i)) ??
    findEach<Match>(t, 'benchmark', i => {
      const j = skipSpace(t, i + 9);
      const k = skipSpace(t, j + 1);
      if (t[j] !== '(' || !isDigitAt(t, k)) {
        return undefined;
      }
      const d = skipWhile(t, k, isDigitAt);
      const m = skipSpace(t, d);
      return d - k >= 4 && t[m] === ',' ? [i, m + 1] : undefined;
    }) ??
    findEach<Match>(t, 'waitfor', i => {
      const j = skipSpace(t, i + 7);
      const k = skipSpace(t, j + 5);
      return j > i + 7 && isWordAt(t, j, 'delay') && t[k] === "'" ? [i, k + 1] : undefined;
    }) ??
    findAny(t, ['dbms_pipe.receive_message'])
  );
}

const SCHEMA_TABLES = ['tables', 'columns', 'schemata', 'routines'];
const SYSTEM_TABLES = [
  'mysql.user',
  'pg_shadow',
  'pg_user',
  'pg_authid',
  'sqlite_master',
  'sqlite_schema',
  'sys.sysobjects',
  'sysobjects',
  'all_tables',
];

export function detectSqliSchema(t: string): Match | undefined {
  return (
    findEach<Match>(t, 'information_schema', i => {
      const j = skipSpace(t, i + 18);
      const k = skipSpace(t, j + 1);
      const n = t[j] === '.' ? wordLengthAt(t, k, SCHEMA_TABLES) : 0;
      return n ? [i, k + n] : undefined;
    }) ??
    findEach<Match>(t, 'from', i => {
      const j = skipSpace(t, i + 4);
      const n = j > i + 4 && isBoundaryBefore(t, i) ? wordLengthAt(t, j, SYSTEM_TABLES) : 0;
      return n ? [i, j + n] : undefined;
    }) ??
    findEach<Match>(t, 'load_file', i => {
      const j = skipSpace(t, i + 9);
      return t[j] === '(' ? [i, j + 1] : undefined;
    }) ??
    findEach<Match>(t, 'into', i => {
      const j = skipSpace(t, i + 4);
      const n = j > i + 4 && isBoundaryBefore(t, i) ? wordLengthAt(t, j, ['outfile', 'dumpfile']) : 0;
      return n ? [i, j + n] : undefined;
    }) ??
    findAny(t, ['@@version', '@@datadir'])
  );
}
