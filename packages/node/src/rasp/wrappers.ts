import * as childProcess from 'node:child_process';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { checkCommand, checkPath } from './sinks';

/** Checks a command as `child_process` runs it: through the shell when `shell` is set. */
function checkSpawn(command: string, args: readonly string[], shell: string | boolean | undefined): void {
  if (!shell) {
    checkCommand(command, args);
    return;
  }
  const isWindows = process.platform === 'win32';
  const shellName = typeof shell === 'string' ? shell : isWindows ? 'cmd.exe' : '/bin/sh';
  const isCmd = isWindows && /(?:^|[\\/])cmd(?:\.exe)?$/i.test(shellName);
  checkCommand(shellName, [isCmd ? '/c' : '-c', [command, ...args].join(' ')]);
}

/** `child_process.exec` after `checkCommand`. */
export function exec(
  command: string,
  options: childProcess.ExecOptions & { encoding?: BufferEncoding } = {},
  callback?: (error: childProcess.ExecException | null, stdout: string, stderr: string) => void,
): childProcess.ChildProcess {
  checkSpawn(command, [], options.shell || true);
  return childProcess.exec(command, options, callback);
}

/** `child_process.execFile` after `checkCommand`. */
export function execFile(
  file: string,
  args: readonly string[] = [],
  options: childProcess.ExecFileOptions & { encoding?: BufferEncoding } = {},
  callback?: (error: childProcess.ExecFileException | null, stdout: string, stderr: string) => void,
): childProcess.ChildProcess {
  checkSpawn(file, args, options.shell);
  return childProcess.execFile(file, args, options, callback);
}

/** `child_process.spawn` after `checkCommand`. */
export function spawn(
  command: string,
  args: readonly string[] = [],
  options: childProcess.SpawnOptions = {},
): childProcess.ChildProcess {
  checkSpawn(command, args, options.shell);
  return childProcess.spawn(command, args, options);
}

/** Resolves symbolic links. For a file that does not exist yet, those of its directory. */
async function resolveLinks(file: string): Promise<string> {
  try {
    return await fs.realpath(file);
  } catch (error) {
    const isDangling = await fs.lstat(file).then(
      () => true,
      () => false,
    );
    if (isDangling || (error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error;
    }
    return path.join(await fs.realpath(path.dirname(file)), path.basename(file));
  }
}

/**
 * Opens `name` under the directory `base` after `checkPath`. A file outside `base`, also through a symbolic link, is
 * never opened, whatever the mode: in monitor mode this is an `EACCES` error.
 */
export async function open(
  base: string,
  name: string,
  flags: string | number = 'r',
  mode?: number,
): Promise<fs.FileHandle> {
  const file = checkPath(base, name);
  if (!base) {
    return fs.open(file, flags, mode);
  }
  const [root, target] = await Promise.all([fs.realpath(base), resolveLinks(file)]);
  const relative = path.relative(root, target);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw Object.assign(new Error('EACCES: the path leaves its base directory'), { code: 'EACCES', path: name });
  }
  return fs.open(target, flags, mode);
}

/** Reads `name` under the directory `base`, see `open`. */
export async function readFile(base: string, name: string): Promise<Buffer>;
export async function readFile(base: string, name: string, encoding: BufferEncoding): Promise<string>;
export async function readFile(base: string, name: string, encoding?: BufferEncoding): Promise<Buffer | string> {
  const file = await open(base, name);
  try {
    return await file.readFile(encoding);
  } finally {
    await file.close();
  }
}
