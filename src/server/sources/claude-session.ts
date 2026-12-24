// One session of Claude Code with all its helpers.
import { basename } from 'node:path';

import type { State } from '../../shared/types.ts';
import { AgentLog } from '../log/agent-log.ts';
import { parse, Tail } from '../log/tail.ts';
import { helperFiles, readJson, type Running } from './claude-files.ts';
import { briefOf, readClaudeLine } from './claude-lines.ts';
import { type Found, MINUTE } from './source.ts';

const LOOK_FOR_HELPERS = 1500;
const SHOWN_DONE = 8;
/** A helper that is silent this long, with nothing running, was ended by somebody. */
const SILENT = 15 * MINUTE;

interface Helper {
  id: string;
  name: string;
  role?: string;
  tail: Tail;
  log: AgentLog;
}

export class ClaudeSession {
  readonly log: AgentLog;
  readonly id: string;
  private readonly path: string;
  private readonly account: string;
  private readonly tail: Tail;
  private readonly helpers = new Map<string, Helper>();
  private readonly journals = new Map<string, Tail>();
  private readonly finished = new Set<string>();
  private title?: string;
  private lookedAt = 0;

  constructor(id: string, path: string, account: string, cwd = '') {
    this.id = id;
    this.account = account;
    this.path = path;
    this.tail = new Tail(path);
    this.log = new AgentLog(cwd);
  }

  private read(now: number): void {
    for (const text of this.tail.read()) {
      const line = parse(text);
      if (!line || line.isSidechain) continue;
      this.log.cwd ||= typeof line.cwd === 'string' ? line.cwd : '';
      if (line.type === 'custom-title' || line.type === 'ai-title') {
        this.title = line.customTitle ?? line.aiTitle ?? this.title;
      }
      readClaudeLine(this.log, line);
    }
    if (now - this.lookedAt > LOOK_FOR_HELPERS) this.lookForHelpers(now);
    for (const journal of this.journals.values()) {
      for (const text of journal.read()) {
        const line = parse(text);
        if (line?.type === 'result' && line.agentId) this.finished.add(line.agentId);
      }
    }
    for (const { tail, log } of this.helpers.values()) {
      for (const text of tail.read()) {
        const line = parse(text);
        if (line) readClaudeLine(log, line);
      }
    }
  }

  private lookForHelpers(now: number): void {
    this.lookedAt = now;
    for (const path of helperFiles(this.path)) {
      const name = basename(path);
      if (name === 'journal.jsonl' && !this.journals.has(path)) {
        this.journals.set(path, new Tail(path));
      }
      const id = /^agent-(\w+)\.jsonl$/.exec(name)?.[1];
      if (!id || this.helpers.has(id)) continue;
      const about = readJson(path.replace(/\.jsonl$/, '.meta.json'));
      const label: string = about?.description ?? about?.agentType ?? id.slice(0, 6);
      const role: string | undefined = about?.isBuiltIn === false ? about.agentType : undefined;
      const log = new AgentLog(this.log.cwd);
      this.helpers.set(id, { id, name: label, role, tail: new Tail(path), log });
    }
  }

  private stateOfHelper({ id, log }: Helper, isAlive: boolean, now: number): State {
    if (this.finished.has(id)) return 'done';
    if (log.isResting) return log.wasCut ? 'stopped' : 'done';
    if (!isAlive) return 'stopped';
    const limit = log.isBusyWithTool ? 4 * SILENT : SILENT;
    return now - log.lastAt > limit ? 'stopped' : 'working';
  }

  private stateOfMain(running: Running | null, isAlive: boolean, isWatching: boolean): State {
    const { log } = this;
    if (!isAlive) return log.isResting && !log.wasCut ? 'done' : 'stopped';
    if (running?.status === 'waiting' || log.current.verb === 'ask') return 'asking';
    if (!log.isResting)
      return isWatching && log.current.verb === 'delegate' ? 'watching' : 'working';
    if (isWatching) return 'watching';
    if (log.wasCut) return 'stopped';
    return log.question ? 'asking' : 'idle';
  }

  /** `isStarted`: its program was started here and runs, even if it has not said a word yet. */
  poll(now: number, running: Running | null, isAlive: boolean, isStarted = false): Found[] {
    this.read(now);
    const helpers = [...this.helpers.values()]
      .filter(({ log }) => log.lastAt)
      .map((helper) => ({ helper, state: this.stateOfHelper(helper, isAlive, now) }));
    const active = helpers.filter(({ state }) => state === 'working');
    const over = helpers
      .filter(({ state }) => state !== 'working')
      .sort((a, b) => b.helper.log.lastAt - a.helper.log.lastAt)
      .slice(0, SHOWN_DONE);
    const base = { sessionId: this.id, tool: 'claude' as const, account: this.account };
    const name = running?.name ?? this.title ?? briefOf(this.log.brief ?? '').slice(0, 60);
    const seen = this.stateOfMain(running, isAlive, active.length > 0);
    const state = isStarted && seen === 'idle' ? 'working' : seen;
    return [
      {
        ...base,
        id: this.id,
        name: name || 'Claude Code',
        state,
        log: this.log,
        isOpen: running !== null,
        transcript: this.path,
      },
      ...[...active, ...over].map(({ helper, state: how }) => {
        return {
          ...base,
          id: helper.id,
          parentId: this.id,
          name: helper.name,
          role: helper.role,
          state: how,
          log: helper.log,
        };
      }),
    ];
  }
}
