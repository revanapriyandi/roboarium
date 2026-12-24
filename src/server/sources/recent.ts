// Most tools write one growing file per session. This keeps track of the files of today.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { AgentLog } from '../log/agent-log.ts';
import { parse, Tail } from '../log/tail.ts';
import { MINUTE } from './source.ts';

const LOOK_AGAIN = 2500;
const RECENT = 45 * MINUTE;

export interface Followed {
  path: string;
  log: AgentLog;
  /** Room for what a reader wants to remember about this file. */
  notes: Record<string, any>;
}

type ReadLine = (file: Followed, line: Record<string, any>) => void;

/** `find` names the files that may be sessions. Only those that changed lately are read. */
export function followRecent(find: () => string[], readLine: ReadLine) {
  const followed = new Map<string, Followed & { tail: Tail }>();
  let lookedAt = 0;

  const look = (now: number): void => {
    lookedAt = now;
    const recent = new Set(
      find().filter((path) => {
        try {
          return now - statSync(path).mtimeMs < RECENT;
        } catch {
          return false;
        }
      }),
    );
    for (const path of followed.keys()) if (!recent.has(path)) followed.delete(path);
    for (const path of recent) {
      if (followed.has(path)) continue;
      followed.set(path, { path, tail: new Tail(path), log: new AgentLog(''), notes: {} });
    }
  };

  return (now: number): Followed[] => {
    if (now - lookedAt > LOOK_AGAIN) look(now);
    for (const file of followed.values()) {
      for (const text of file.tail.read()) {
        const line = parse(text);
        if (line) readLine(file, line);
      }
    }
    return [...followed.values()].filter(({ log }) => log.lastAt);
  };
}

/** Folders inside a folder, newest name first. Empty when there is none. */
export function inside(folder: string): string[] {
  try {
    return readdirSync(folder)
      .sort()
      .reverse()
      .map((name) => join(folder, name));
  } catch {
    return [];
  }
}
