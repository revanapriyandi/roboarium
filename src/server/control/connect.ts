// Lets running Claude Code sessions be reached: adds hooks to the settings of the user, after
// the user said so, and takes out exactly the same ones again.
import {
  copyFileSync,
  existsSync,
  readFileSync,
  realpathSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

import { claudeHome } from '../sources/claude-files.ts';
import { prepareHome } from './home.ts';

type Json = Record<string, any>;

const SCRIPT = 'roboarium-hook.mjs';
const QUICK = ['PostToolUse', 'PostToolUseFailure', 'Stop', 'SubagentStop'];

function entry(timeout: number): Json {
  const handler = { type: 'command', command: process.execPath, args: [scriptPath()], timeout };
  return { hooks: [handler] };
}

const scriptPath = (): string => join(prepareHome(), SCRIPT);

/** `patience`: how long a question for permission may wait, in seconds. */
export function hooksFor(patience: number): Json {
  return Object.fromEntries([
    ...QUICK.map((name) => [name, [entry(5)]]),
    ['PermissionRequest', [entry(patience)]],
  ]) as Json;
}

const isOurs = (group: Json): boolean => JSON.stringify(group ?? {}).includes(SCRIPT);

export function withHooks(settings: Json, hooks: Json | null): Json {
  const kept = Object.entries((settings.hooks ?? {}) as Json)
    .map(([name, groups]) => [name, (groups as Json[]).filter((group) => !isOurs(group))] as const)
    .filter(([, groups]) => groups.length);
  const next: Json = Object.fromEntries(kept);
  for (const [name, groups] of Object.entries(hooks ?? {})) {
    next[name] = [...((next[name] as Json[] | undefined) ?? []), ...(groups as Json[])];
  }
  const { hooks: _, ...rest } = settings;
  return Object.keys(next).length ? { ...rest, hooks: next } : rest;
}

const settingsPath = (): string => {
  const path = join(claudeHome(), 'settings.json');
  return existsSync(path) ? realpathSync(path) : path;
};

function readSettings(): Json {
  const path = settingsPath();
  // A file that cannot be understood is left alone: this throws, and nothing is written.
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Json) : {};
}

export function isConnected(): boolean {
  try {
    return Object.values((readSettings().hooks ?? {}) as Json)
      .flat()
      .some((group) => isOurs(group as Json));
  } catch {
    return false;
  }
}

export function installScript(source: string): void {
  copyFileSync(source, scriptPath());
}

export function setConnected(shouldConnect: boolean): void {
  const path = settingsPath();
  const settings = readSettings();
  if (existsSync(path)) copyFileSync(path, `${path}.before-roboarium`);
  const next = withHooks(settings, shouldConnect ? hooksFor(5) : null);
  const draft = `${path}.roboarium-draft`;
  writeFileSync(draft, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 });
  renameSync(draft, path);
}

/** The settings that are given to agents started from the room. */
export function writeOwnSettings(): string {
  const path = join(prepareHome(), 'own-settings.json');
  writeFileSync(path, JSON.stringify({ hooks: hooksFor(3600) }), { mode: 0o600 });
  return path;
}
