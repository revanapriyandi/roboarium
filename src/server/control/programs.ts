// Finds the programs of the agents, and starts and stops them on every system.
import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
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

/** The task goes in through stdin and never through the command line. */
export function start(
  program: string,
  args: string[],
  { cwd, env, task }: { cwd: string; env: NodeJS.ProcessEnv; task: string },
): ChildProcess {
  // Windows runs .cmd files only through its shell. All arguments are ours, without spaces.
  const isScript = /\.cmd$/i.test(program);
  const child = spawn(isScript ? `"${program}"` : program, args, {
    cwd,
    env,
    shell: isScript,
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
