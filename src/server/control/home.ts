// The folder of this program: its key, and the small script that the hooks run.
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const roboariumHome = (): string =>
  process.env.ROBOARIUM_HOME ?? join(homedir(), '.roboarium');

const PRIVATE = { mode: 0o600 };

export function prepareHome(): string {
  const home = roboariumHome();
  mkdirSync(home, { recursive: true, mode: 0o700 });
  return home;
}

/** Whoever knows the key may steer the agents. It stays the same, so bookmarks go on working. */
export function readKey(): string {
  const path = join(prepareHome(), 'key');
  try {
    const key = readFileSync(path, 'utf8').trim();
    if (/^[\w-]{32,}$/.test(key)) return key;
  } catch {
    // The first start on this computer.
  }
  const key = randomBytes(32).toString('base64url');
  writeFileSync(path, key, PRIVATE);
  return key;
}

/** Tells the hook script where to call. */
export function writeLink(port: number, key: string): void {
  const link = JSON.stringify({ port, key, pid: process.pid });
  writeFileSync(join(prepareHome(), 'link.json'), link, PRIVATE);
}
