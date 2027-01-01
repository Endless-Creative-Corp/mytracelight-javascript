import * as path from 'node:path';
import { getCurrentAgent, type RaspAgent } from './agent';
import { isLetterAt, isOneOfAt } from './chars';
import { getRaspContext } from './context';
import { failOpen } from './failOpen';
import type { RequestInput, RequestInspection } from './inspection';
import { isPlain } from './normalize';
import { type RaspRule, SINK_RULES } from './rules';
import { redactedSample } from './sample';
import { SqlStatement } from './sqlStructure';

const MAX_OCCURRENCES = 16;

/** Returns the first occurrence of `value` in `text` that passes `test`. */
function findOccurrence(
  text: string,
  value: string,
  test: (start: number, end: number) => boolean,
): [start: number, end: number] | undefined {
  let start = text.indexOf(value);
  for (let n = 0; n < MAX_OCCURRENCES && start >= 0; n++) {
    if (test(start, start + value.length)) {
      return [start, start + value.length];
    }
    start = text.indexOf(value, start + 1);
  }
  return undefined;
}

/**
 * Checks a SQL statement that is about to run against the inputs of the current request: an input must not change the
 * structure of the statement. Throws a `RaspBlockedError` in block mode.
 */
export function checkSql(query: string): void {
  failOpen(() => {
    const context = getRaspContext();
    if (!context || !query) {
      return;
    }
    const statement = new SqlStatement(query);
    for (const input of context.request.inputs) {
      if (input.value.length < 2 || isPlain(input.value)) {
        continue;
      }
      const match = findOccurrence(query, input.value, (start, end) => statement.isInjected(start, end));
      const sample = match && redactedSample(query, ...match);
      if (sample !== undefined && context.agent.handleSink(SINK_RULES.sql, 'sql', sample, [input], context.request)) {
        return;
      }
    }
  });
}

const SHELLS = new Set([
  'sh',
  'bash',
  'zsh',
  'dash',
  'ksh',
  'ash',
  'busybox',
  'cmd',
  'cmd.exe',
  'powershell',
  'powershell.exe',
  'pwsh',
  'pwsh.exe',
]);
const SCRIPT_FLAGS = new Set(['-c', '/c', '/k', '-command', '-encodedcommand']);

/** Returns the script of `sh -c script`, `cmd /c script` or `powershell -Command script`. */
function shellScript(args: readonly string[]): string {
  const flag = args.findIndex(arg => SCRIPT_FLAGS.has(arg.toLowerCase()));
  return flag < 0 ? '' : args.slice(flag + 1).join(' ');
}

type BreakoutTest = (script: string, start: number, end: number) => boolean;

/**
 * Whether an input in a cmd.exe command line has a special meaning: `& | < > ^` outside double quotes; `%`, a double
 * quote and line breaks anywhere. Single quotes and backslashes are ordinary characters.
 */
const breaksOutOfCmd: BreakoutTest = (script, start, end) => {
  let inQuotes = false;
  for (let i = 0; i < end; i++) {
    const isInput = i >= start;
    if (script[i] === '"') {
      if (isInput) {
        return true;
      }
      inQuotes = !inQuotes;
    } else if (isInput && (isOneOfAt(script, i, '%\n\r') || (!inQuotes && isOneOfAt(script, i, '&|<>^')))) {
      return true;
    } else if (!inQuotes && script[i] === '^') {
      i++;
    }
  }
  return false;
};

/**
 * Whether an input in a POSIX shell script escapes its quoting: a metacharacter outside quotes, a closing quote, or an
 * expansion inside double quotes.
 */
const breaksOutOfShell: BreakoutTest = (script, start, end) => {
  let quote: string | undefined;
  for (let i = 0; i < end; i++) {
    const c = script.charAt(i);
    const special = quote === "'" ? "'" : quote === '"' ? '"`$' : ';|&`$()<>\n\r';
    if (i >= start && special.includes(c)) {
      return true;
    }
    if (c === quote) {
      quote = undefined;
    } else if (c === '\\' && quote !== "'") {
      i++;
    } else if (!quote && (c === "'" || c === '"')) {
      quote = c;
    }
  }
  return false;
};

/**
 * Checks a command that is about to run against the inputs of the current request: an input that reaches a shell script
 * with metacharacters, names the binary, or is passed as an option. Throws a `RaspBlockedError` in block mode.
 */
export function checkCommand(command: string, args: readonly string[] = []): void {
  failOpen(() => {
    const context = getRaspContext();
    if (!context) {
      return;
    }
    const base = command.slice(Math.max(command.lastIndexOf('/'), command.lastIndexOf('\\')) + 1).toLowerCase();
    // Windows runs batch files through cmd.exe, with the arguments as its command line.
    const isCmd = process.platform === 'win32' && /^cmd(?:\.exe)?$|\.(?:bat|cmd)$/.test(base);
    const script = SHELLS.has(base) ? shellScript(args) : isCmd ? args.join(' ') : undefined;

    for (const input of context.request.inputs) {
      const matches = matchCommandInput(input.value, command, args, script, isCmd ? breaksOutOfCmd : breaksOutOfShell);
      for (const [rule, sample] of matches) {
        if (context.agent.handleSink(rule, 'exec', sample, [input], context.request)) {
          return;
        }
      }
    }
  });
}

function matchCommandInput(
  value: string,
  command: string,
  args: readonly string[],
  script: string | undefined,
  breaksOut: BreakoutTest,
): Array<[rule: RaspRule, sample: string]> {
  const matches: Array<[RaspRule, string]> = [];
  if (value && command === value) {
    matches.push([SINK_RULES.binary, redactedSample(value)]);
  }
  if (value && script !== undefined) {
    const match = findOccurrence(script, value, (start, end) => breaksOut(script, start, end));
    if (match) {
      matches.push([SINK_RULES.shell, redactedSample(script, ...match)]);
    }
  } else if (/^-(?:[a-z]|-.)/i.test(value) && args.includes(value)) {
    matches.push([SINK_RULES.argument, redactedSample(value)]);
  }
  return matches;
}

/**
 * Returns the request inputs contained in `text`: the longest, then the others that are malicious by themselves, which
 * must not hide behind an allowlisted one.
 */
function findInputsIn(
  request: RequestInspection | undefined,
  text: string,
  isMalicious: (value: string) => boolean,
): RequestInput[] {
  const contained = request?.inputs.filter(input => input.value.length >= 2 && text.includes(input.value)) ?? [];
  let longest = contained[0];
  for (const input of contained) {
    if (longest && input.value.length > longest.value.length) {
      longest = input;
    }
  }
  return longest ? [longest, ...contained.filter(input => input !== longest && isMalicious(input.value))] : [];
}

function leavesBase(root: string, fullPath: string, name: string): boolean {
  const relative = path.relative(root, fullPath);
  return (
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative) ||
    (process.platform === 'win32' && (isDrivePath(name) || /^[\\/]{2}[^\\/]/.test(name)))
  );
}

function isDrivePath(name: string): boolean {
  return name[1] === ':' && isLetterAt(name.toLowerCase(), 0);
}

/**
 * Returns the path of `name` under the directory `base`. A path that leaves `base` or contains a NUL byte is a detection
 * whether or not it came from the request. Throws a `RaspBlockedError` in block mode.
 *
 * Use the returned path: an absolute `name` is resolved under `base`. With an empty `base`, only NUL bytes and `..`
 * segments from the request are detected.
 */
export function checkPath(base: string, name: string): string {
  const root = base && path.normalize(base);
  const fullPath = base ? path.join(root, name) : path.normalize(name);
  failOpen(() => {
    const agent: RaspAgent = getCurrentAgent();
    const request = getRaspContext()?.request;
    const hasNullByte = name.includes('\0');
    const hasDotDot = name.split(/[\\/]/).includes('..');
    const escapes = base ? leavesBase(root, fullPath, name) : hasDotDot;
    if (!hasNullByte && !escapes) {
      return;
    }
    if (hasNullByte) {
      const inputs = findInputsIn(request, name, value => value.includes('\0'));
      agent.handleSink(SINK_RULES.pathNull, 'file', redactedSample(name), inputs, request);
    }
    if (escapes) {
      const inputs = findInputsIn(request, name, value => value.includes('..') || isDrivePath(value));
      if (base || inputs.length) {
        agent.handleSink(SINK_RULES.pathEscape, 'file', redactedSample(name), inputs, request);
      }
    }
  });
  return fullPath;
}
