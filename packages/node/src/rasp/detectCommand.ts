import {
  findEach,
  isDigitAt,
  isIdentAt,
  isLetterAt,
  isOneOfAt,
  prefixLengthAt,
  skipSpace,
  skipWhile,
  wordLengthAt,
} from './chars';
import type { Match } from './types';

/** End of one of `flags` when it follows position `j` after whitespace. */
function flagAfter(t: string, j: number, flags: readonly string[]): number | undefined {
  const k = skipSpace(t, j);
  const n = k > j ? wordLengthAt(t, k, flags) : 0;
  return n ? k + n : undefined;
}

/** End of a `-x` option that follows position `j` after whitespace. */
function optionAfter(t: string, j: number): number | undefined {
  const k = skipSpace(t, j);
  return k > j && t[k] === '-' && isLetterAt(t, k + 1) ? k + 2 : undefined;
}

function digitAfter(t: string, j: number): number | undefined {
  const k = skipSpace(t, j);
  return k > j && isDigitAt(t, k) ? k + 1 : undefined;
}

/** End of the options that an earlier curl or wget skipped without finding a URL. */
interface ScanState {
  noUrlBefore: number;
}

function downloadUrlAfter(t: string, j: number, state: ScanState): number | undefined {
  let k = skipSpace(t, j);
  // Skipping the same options again for every command in between would cost quadratic time.
  if (k === j || (t[k] === '-' && k < state.noUrlBefore)) {
    return undefined;
  }
  while (t[k] === '-') {
    k = skipSpace(
      t,
      skipWhile(t, k, (s, i) => s[i] !== ' '),
    );
  }
  const n = prefixLengthAt(t, k, ['http://', 'https://', 'ftp://']);
  if (!n) {
    state.noUrlBefore = Math.max(state.noUrlBefore, k);
  }
  return n ? k + n : undefined;
}

type CommandMatcher = (t: string, i: number, end: number, state: ScanState) => number | undefined;

const interpreter: CommandMatcher = (t, _i, end) => flagAfter(t, end, ['-c', '-e', '-r']);
const shell: CommandMatcher = (t, _i, end) => flagAfter(t, end, ['-c', '-i']);
const netcat: CommandMatcher = (t, _i, end) => optionAfter(t, end);
const download: CommandMatcher = (t, _i, end, state) => downloadUrlAfter(t, end, state);
const always: CommandMatcher = (_t, _i, end) => end;

/** Commands that identify an attack after a separator, by their whole word; each returns the end of the match. */
const COMMANDS = new Map<string, CommandMatcher>([
  [
    'cat',
    (t, _i, end) => {
      const k = skipSpace(t, end);
      return k > end && prefixLengthAt(t, k, ['/etc/', '/proc/']) ? k + 5 : undefined;
    },
  ],
  ['id', (t, _i, end) => (end === t.length || isOneOfAt(t, end, ';`)&') ? end : undefined)],
  ['whoami', always],
  ['ifconfig', always],
  ['ipconfig', always],
  ['uname', (t, _i, end) => optionAfter(t, end)],
  ['wget', download],
  ['curl', download],
  ['nc', netcat],
  ['ncat', netcat],
  ['netcat', netcat],
  ['bash', shell],
  ['sh', shell],
  ['zsh', shell],
  ['dash', shell],
  ['cmd', (t, _i, end) => flagAfter(t, t.startsWith('.exe', end) ? end + 4 : end, ['/c', '/k'])],
  [
    'ping',
    (t, _i, end) => {
      const flag = flagAfter(t, end, ['-c', '-n']);
      const k = flag === undefined ? 0 : skipSpace(t, flag);
      return flag !== undefined && isDigitAt(t, k) ? k + 1 : undefined;
    },
  ],
  ['sleep', (t, _i, end) => digitAfter(t, end)],
  ['python', interpreter],
  ['python3', interpreter],
  ['perl', interpreter],
  ['ruby', interpreter],
  ['php', interpreter],
  ['node', interpreter],
  ['rm', (t, _i, end) => flagAfter(t, end, ['-rf', '-fr'])],
]);

const MAX_COMMAND_LENGTH = 32;

/** End of a recognizable attack command at `i`. */
function shellCommand(t: string, i: number, state: ScanState): number | undefined {
  if (!isLetterAt(t, i)) {
    return undefined;
  }
  if (t.startsWith('powershell', i) || t.startsWith('pwsh', i)) {
    const end = skipWhile(t, i, (s, k) => isIdentAt(s, k) || s[k] === '.');
    const k = skipSpace(t, end);
    return k > end && t[k] === '-' ? k + 1 : undefined;
  }
  let end = i;
  while (isIdentAt(t, end) && end - i < MAX_COMMAND_LENGTH) {
    end++;
  }
  return COMMANDS.get(t.slice(i, end))?.(t, i, end, state);
}

export function detectCommandChain(t: string): Match | undefined {
  const state = { noUrlBefore: 0 };
  for (let i = 0; i < t.length; i++) {
    let n = 0;
    const c = t[i];
    if (c === ';' || c === '`') {
      n = 1;
    } else if (c === '|' || c === '&') {
      n = t[i + 1] === c ? 2 : 1;
    } else if (c === '$' && t[i + 1] === '(') {
      n = 2;
    }
    if (!n) {
      continue;
    }
    const end = shellCommand(t, skipSpace(t, i + n), state);
    if (end !== undefined) {
      return [i, end];
    }
    i += n - 1;
  }
  return undefined;
}

export function detectReverseShell(t: string): Match | undefined {
  for (const device of ['/dev/tcp/', '/dev/udp/']) {
    const i = t.indexOf(device);
    if (i >= 0 && isDigitAt(t, i + 9)) {
      return [i, i + 10];
    }
  }
  for (const separator of ['${ifs}', '$ifs$9']) {
    const i = t.indexOf(separator);
    if (i >= 0) {
      return [i, i + 6];
    }
  }
  const i = t.indexOf('mkfifo');
  const j = skipSpace(t, i + 6);
  return i >= 0 && j > i + 6 && t.startsWith('/tmp/', j) ? [i, j + 5] : undefined;
}

export function detectShellshock(t: string): Match | undefined {
  return findEach(t, '()', i => {
    let j = skipSpace(t, i + 2);
    for (const c of ['{', ':', ';', '}', ';']) {
      if (t[j] === c) {
        j = skipSpace(t, j + 1);
      } else if (c !== ':') {
        return undefined;
      }
    }
    return [i, j];
  });
}
