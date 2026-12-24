// Claude Code keeps every account in a folder of its own (CLAUDE_CONFIG_DIR). This finds those
// folders and asks Claude Code who is signed in. It never opens the files with the credentials.
import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

import type { Account } from '../../shared/types.ts';
import { BadRequest } from '../bad-request.ts';
import { claudeHome } from '../sources/claude-files.ts';
import { parse } from '../log/tail.ts';

const ASK_AGAIN = 5 * 60_000;
const PREFIX = '.claude-';

export const environmentFor = (home: string): NodeJS.ProcessEnv =>
  // The usual folder has to stay unnamed: only then Claude Code finds the usual sign-in.
  home === join(homedir(), '.claude') ? process.env : { ...process.env, CLAUDE_CONFIG_DIR: home };

function otherHomes(): string[] {
  try {
    return readdirSync(homedir())
      .filter((name) => name.startsWith(PREFIX))
      .map((name) => join(homedir(), name))
      .filter((path) =>
        ['.claude.json', 'projects', '.roboarium'].some((mark) => existsSync(join(path, mark))),
      );
  } catch {
    return [];
  }
}

export class Accounts {
  private readonly program: string | null;
  private readonly known = new Map<string, Account>();
  private askedAt = 0;

  constructor(program: string | null) {
    this.program = program;
    this.homes();
  }

  /** The first one is the usual account. */
  homes(): string[] {
    const homes = [...new Set([claudeHome(), ...otherHomes()])];
    for (const home of homes) {
      if (this.known.has(home)) continue;
      const name = basename(home).replace(PREFIX, '').replace(/^\./, '');
      this.known.set(home, { id: home, name, isReady: false });
      this.ask(home);
    }
    return homes;
  }

  list(now: number): Account[] {
    if (now - this.askedAt > ASK_AGAIN) this.refresh(now);
    return this.homes().map((home) => this.known.get(home)!);
  }

  refresh(now: number): void {
    this.askedAt = now;
    for (const home of this.known.keys()) this.ask(home);
  }

  private ask(home: string): void {
    if (!this.program) return;
    const options = { env: environmentFor(home), windowsHide: true, timeout: 60_000 };
    execFile(this.program, ['auth', 'status'], options, (_, printed) => {
      const about = parse(printed.trim());
      const known = this.known.get(home);
      if (!about || !known) return;
      this.known.set(home, {
        ...known,
        name: about.email ?? known.name,
        plan: about.subscriptionType ?? undefined,
        isReady: about.loggedIn === true,
      });
    });
  }

  /** Makes a folder for one more account. Signing in happens in the browser, by its owner. */
  add(name: string): string {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 30);
    if (!slug) throw new BadRequest('Give the account a name');
    const home = join(homedir(), PREFIX + slug);
    mkdirSync(join(home, '.roboarium'), { recursive: true, mode: 0o700 });
    this.homes();
    this.signIn(home);
    return home;
  }

  signIn(home: string): void {
    if (!this.program || !this.known.has(home)) throw new BadRequest('Unknown account');
    const child = spawn(this.program, ['auth', 'login', '--claudeai'], {
      env: environmentFor(home),
      stdio: 'ignore',
      windowsHide: true,
    });
    child.on('error', () => undefined);
    child.on('close', () => this.ask(home));
  }
}
