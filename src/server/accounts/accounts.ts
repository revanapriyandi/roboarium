// Finds the accounts of the AI tools on this computer, and asks each tool who is signed in.
// It never opens the files with the credentials.
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

import type { Account, Tool } from '../../shared/types.ts';
import { BadRequest } from '../bad-request.ts';
import { ask, open } from '../control/programs.ts';
import { environmentFor, folderFor, type Keeper, KEEPERS } from './keepers.ts';

const ASK_AGAIN = 5 * 60_000;

function otherHomes({ prefix, marks }: Keeper): string[] {
  try {
    return readdirSync(homedir())
      .filter((name) => name.startsWith(prefix))
      .map((name) => join(homedir(), name))
      .filter((path) => marks.some((mark) => existsSync(join(path, mark))));
  } catch {
    return [];
  }
}

export class Accounts {
  private readonly programs: Partial<Record<Tool, string>>;
  /** By their folder, which is also their id. */
  private readonly known = new Map<string, Account>();
  private askedAt = 0;

  constructor(programs: Partial<Record<Tool, string>>) {
    this.programs = programs;
  }

  /** The folders of all accounts of a tool. The first one is the usual one. */
  homes(tool: Tool): string[] {
    const keeper = KEEPERS[tool];
    if (!keeper) return [];
    const usual = keeper.usual();
    const homes = [...new Set([usual, ...otherHomes(keeper)])];
    for (const home of homes) {
      if (this.known.has(home)) continue;
      const folder = basename(home);
      const name = folder.replace(keeper.prefix, '').replace(/^\./, '');
      this.known.set(home, { id: home, tool, name, isReady: false });
      this.ask(home);
    }
    return homes;
  }

  /** Only of tools that are here. */
  list(now: number): Account[] {
    if (now - this.askedAt > ASK_AGAIN) this.refresh(now);
    return (Object.keys(KEEPERS) as Tool[])
      .filter((tool) => this.programs[tool])
      .flatMap((tool) => this.homes(tool).map((home) => this.known.get(home)!));
  }

  refresh(now: number): void {
    this.askedAt = now;
    for (const home of this.known.keys()) this.ask(home);
  }

  private ask(home: string): void {
    const { tool } = this.known.get(home)!;
    const [program, keeper] = [this.programs[tool], KEEPERS[tool]!];
    if (!program) return;
    ask(program, keeper.status, environmentFor(tool, home), (printed, complained) => {
      const about = keeper.read(printed, complained);
      if (about) this.known.set(home, { ...this.known.get(home)!, ...about });
    });
  }

  /** Makes a folder for one more account. Signing in happens in the browser, by its owner. */
  add(tool: Tool, name: string): string {
    const keeper = KEEPERS[tool];
    if (!keeper || !this.programs[tool]) throw new BadRequest('This tool is not installed');
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 30);
    if (!slug) throw new BadRequest('Give the account a name');
    const home = folderFor(keeper, slug);
    mkdirSync(join(home, '.roboarium'), { recursive: true, mode: 0o700 });
    this.homes(tool);
    this.signIn(home);
    return home;
  }

  signIn(home: string): void {
    const tool = this.known.get(home)?.tool;
    const program = tool && this.programs[tool];
    if (!program) throw new BadRequest('Unknown account');
    open(program, KEEPERS[tool]!.signIn, environmentFor(tool, home), () => this.ask(home));
  }
}
