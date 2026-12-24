// Finds the programs of the agents, and starts and stops them on every system.
import { type ChildProcess, execFile, spawn, spawnSync } from 'node:child_process';
import { accessSync, constants, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

const IS_WINDOWS = process.platform === 'win32';
const ENDINGS = IS_WINDOWS ? ['.exe', '.cmd'] : [''];
// Started from a desktop icon, a program often gets a shorter list of folders.
const USUAL = [join(homedir(), '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin'];

export function findProgram(name: string): string | null {
  const folders = [...(process.env.PATH ?? '').split(delimiter), ...USUAL].filter(Boolean);
  for (const ending of ENDINGS) {
    for (const folder of folders) {
      const path = join(folder, name + ending);
      try {
        accessSync(path, constants.X_OK);
        if (statSync(path).isFile()) return path;
      } catch {
        // Not in this folder.
      }
    }
  }
  return null;
}

/** Windows runs .cmd files only through its shell. All arguments are ours, without spaces. */
function runnable(program: string): { file: string; shell: boolean } {
  const shell = /\.cmd$/i.test(program);
  return { file: shell ? `"${program}"` : program, shell };
}

/** Runs something short, and hands over what it printed, also when it failed. */
export function ask(
  program: string,
  args: string[],
  env: NodeJS.ProcessEnv,
  hear: (printed: string, complained: string) => void,
): void {
  const { file, shell } = runnable(program);
  const options = { env, shell, windowsHide: true, timeout: 60_000 };
  execFile(file, args, options, (_, printed, complained) => hear(printed, complained));
}

/** Runs something that opens a page in the browser, and waits there for its user. */
export function open(
  program: string,
  args: string[],
  env: NodeJS.ProcessEnv,
  onDone: () => void,
): void {
  const { file, shell } = runnable(program);
  const options = { env, shell, windowsHide: true, timeout: 15 * 60_000 };
  const child = spawn(file, args, { ...options, stdio: 'ignore' });
  child.on('error', () => undefined);
  child.on('close', onDone);
}

/** The task goes in through stdin and never through the command line. */
export function start(
  program: string,
  args: string[],
  { cwd, env, task }: { cwd: string; env: NodeJS.ProcessEnv; task: string },
): ChildProcess {
  const { file, shell } = runnable(program);
  const child = spawn(file, args, {
    cwd,
    env,
    shell,
    windowsHide: true,
    detached: !IS_WINDOWS,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  child.stdin?.on('error', () => undefined);
  child.stdin?.end(task);
  return child;
}

/** With everything it started, such as a test server. */
export function end({ pid }: ChildProcess): void {
  if (!pid) return;
  if (IS_WINDOWS) spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
  else {
    try {
      process.kill(-pid, 'SIGTERM');
    } catch {
      // It ended by itself in the meantime.
    }
  }
}
