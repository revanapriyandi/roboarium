// OpenCode keeps everything in one SQLite database. It is opened for reading only.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { AgentLog } from '../log/agent-log.ts';
import { todosOf } from '../log/plan.ts';
import { describeTool } from '../log/tools.ts';
import { MINUTE, type Source, stateBySilence } from './source.ts';

type Json = Record<string, any>;

const EVERY = 1000;

export const opencodeFile = (): string =>
  join(process.env.XDG_DATA_HOME ?? join(homedir(), '.local', 'share'), 'opencode', 'opencode.db');

export function readOpenCodePart(log: AgentLog, id: string, part: Json, at: number): void {
  if (part.type === 'text') log.say(at, part.text ?? '');
  if (part.type === 'step-start') log.wake(at);
  if (part.type === 'step-finish' && part.reason === 'stop') log.rest(at);
  if (part.type !== 'tool') return;
  const state: Json = part.state ?? {};
  const began = describeTool(part.tool ?? '', state.input);
  const known = log.steps.find((step) => step.id === id);
  if (!known) log.begin(id, state.time?.start ?? at, began);
  else if (!known.end) log.correct(id, began);
  if (!known?.end && /^(?:completed|error)$/.test(state.status)) {
    const output = String(state.output ?? state.error ?? '');
    log.finish(id, state.time?.end ?? at, output, state.status === 'error');
  }
}

export function createOpenCode(file = opencodeFile()): Source {
  const logs = new Map<string, { log: AgentLog; at: number }>();
  let db: DatabaseSync | null = null;
  let isBroken = false;
  let polledAt = 0;
  let last: ReturnType<Source['poll']> = [];

  const open = (): DatabaseSync | null => {
    if (db || isBroken || !existsSync(file)) return db;
    try {
      const { DatabaseSync: Database } = process.getBuiltinModule('node:sqlite');
      db = new Database(file, { readOnly: true });
    } catch {
      isBroken = true;
    }
    return db;
  };

  const read = (store: DatabaseSync, now: number): ReturnType<Source['poll']> => {
    const sessions = store
      .prepare('select * from session where time_updated > ? order by time_updated desc limit 20')
      .all(now - 45 * MINUTE) as Json[];
    return sessions.flatMap((session) => {
      const entry = logs.get(session.id) ?? { log: new AgentLog(session.directory), at: 0 };
      logs.set(session.id, entry);
      const parts = store
        .prepare('select * from part where session_id = ? and time_updated >= ? order by id')
        .all(session.id, entry.at) as Json[];
      for (const { id, data, time_updated: at } of parts) {
        readOpenCodePart(entry.log, id, JSON.parse(data) as Json, at);
        entry.at = Math.max(entry.at, at);
      }
      entry.log.todos = todosOf(
        store.prepare('select * from todo where session_id = ? order by position').all(session.id),
      );
      const state = stateBySilence(entry.log, now);
      const parentId: string | undefined = session.parent_id ?? undefined;
      const base = { id: session.id, sessionId: session.id, parentId, log: entry.log };
      return state ? [{ ...base, tool: 'opencode' as const, name: session.title, state }] : [];
    });
  };

  return {
    tool: 'opencode',
    poll: (now) => {
      if (now - polledAt < EVERY) return last;
      polledAt = now;
      const store = open();
      try {
        last = store ? read(store, now) : [];
      } catch {
        // Locked for a moment, or a version with other tables. The rest of the room goes on.
        last = [];
      }
      return last;
    },
  };
}
