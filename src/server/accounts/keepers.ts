// Tools that keep every account in a folder of its own, and how to ask them who is signed in.
// To add another one, name its folder and its commands here. Tools that are missing here know one
// account at a time, and are read under whatever account their user signed in with.
import { homedir } from 'node:os';
import { join } from 'node:path';

import type { Account, Tool } from '../../shared/types.ts';
import { parse } from '../log/tail.ts';
import { claudeHome } from '../sources/claude-files.ts';
import { codexHome } from '../sources/codex.ts';

export interface Keeper {
  /** The folder it uses when nobody names another one. */
  usual: () => string;
  /** Names another folder. */
  variable: string;
  /** What the other folders begin with. */
  prefix: string;
  /** At least one of these is in a folder that really holds an account. */
  marks: string[];
  status: string[];
  signIn: string[];
  /** Null when the answer says nothing about it. */
  read: (printed: string, complained: string) => Omit<Partial<Account>, 'id' | 'tool'> | null;
}

export const KEEPERS: Partial<Record<Tool, Keeper>> = {
  claude: {
    usual: claudeHome,
    variable: 'CLAUDE_CONFIG_DIR',
    prefix: '.claude-',
    marks: ['.claude.json', 'projects', '.roboarium'],
    status: ['auth', 'status'],
    signIn: ['auth', 'login', '--claudeai'],
    read: (printed) => {
      const about = parse(printed.trim());
      if (!about) return null;
      const { email, subscriptionType: plan, loggedIn } = about;
      return { ...(email && { name: email }), plan: plan ?? undefined, isReady: loggedIn === true };
    },
  },
  codex: {
    usual: codexHome,
    variable: 'CODEX_HOME',
    prefix: '.codex-',
    marks: ['sessions', '.roboarium'],
    status: ['login', 'status'],
    signIn: ['login'],
    read: (printed, complained) => {
      const [, not, plan] =
        /(Not logged in)|Logged in using (?:an? )?(ChatGPT|API key)/i.exec(printed + complained) ??
        [];
      return not || plan ? { plan, isReady: !not } : null;
    },
  },
};

/** The usual folder stays unnamed: only then Claude Code finds the usual sign-in. */
export function environmentFor(tool: Tool, home: string): NodeJS.ProcessEnv {
  const keeper = KEEPERS[tool];
  if (!keeper || home === keeper.usual()) return process.env;
  return { ...process.env, [keeper.variable]: home };
}

export const folderFor = ({ prefix }: Keeper, name: string): string =>
  join(homedir(), prefix + name);
