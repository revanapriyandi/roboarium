// Puts everything together that the room shows.
import type { Agent, AgentDetail, Alert, Brick, Project, Reach, Room } from '../../shared/types.ts';
import type { Desk } from '../control/desk.ts';
import { baseName, tidy } from '../log/paths.ts';
import { checklistOf } from '../log/plan.ts';
import type { Found, Source } from '../sources/source.ts';
import { alertsOf } from './alerts.ts';

const BRICKS = 260;
const STEPS = 60;

const todosOf = ({ log, name }: Found) =>
  log.todos.length && log.todos.some(({ state }) => state !== 'done')
    ? log.todos
    : ([checklistOf(log.notes, name), log.todos].find((list) => list.length) ?? []);

function reachOf(one: Found, isOwn: boolean, isConnected: boolean): Reach {
  const { tool, state, parentId, log } = one;
  const isOver = log.isResting || state === 'done' || state === 'stopped';
  const canStart = tool === 'claude' || tool === 'codex';
  if (!canStart) return { message: null, stop: false, why: 'watchOnly' };
  if (isOver && state !== 'watching') return { message: parentId ? null : 'resume', stop: false };
  if (tool === 'codex') return { message: null, stop: isOwn, why: isOwn ? undefined : 'watchOnly' };
  // Its question stands in its own window, and nothing goes on before that is answered.
  if (state === 'asking' && log.question) return { message: null, stop: false, why: 'window' };
  if (isOwn || isConnected) return { message: 'now', stop: true };
  return { message: null, stop: false, why: 'connect' };
}

function bricksOf(found: Found[], alerts: Alert[]): Brick[] {
  const shared = new Set(
    alerts.flatMap(({ type, id }) => (type === 'conflict' ? [id.slice(9)] : [])),
  );
  const newest = new Map<string, Brick>();
  for (const { id, log } of found) {
    for (const { path, full, count, at } of log.files.values()) {
      const known = newest.get(full);
      if (known && known.at > at) known.count += count;
      else newest.set(full, { path, full, agentId: id, count: count + (known?.count ?? 0), at });
    }
  }
  // Oldest first: the tower grows, and what stands stays where it is.
  return [...newest.values()]
    .map((brick) => (shared.has(brick.full) ? { ...brick, isShared: true } : brick))
    .sort((a, b) => a.at - b.at)
    .slice(-BRICKS);
}

function projectsOf(agents: Agent[]): Project[] {
  const projects = new Map<string, Project>();
  for (const { project: path, state } of agents) {
    const entry = projects.get(path) ?? { path, name: baseName(path) || path, live: 0 };
    if (state === 'working' || state === 'watching' || state === 'asking') entry.live += 1;
    projects.set(path, entry);
  }
  return [...projects.values()].sort((a, b) => b.live - a.live || a.name.localeCompare(b.name));
}

export class RoomService {
  private found: Found[] = [];
  private readonly sources: Source[];
  private readonly desk: Desk;

  constructor(sources: Source[], desk: Desk) {
    this.sources = sources;
    this.desk = desk;
  }

  find(id: string): Found | undefined {
    return this.found.find((one) => one.id === id);
  }

  private toAgent(one: Found): Agent {
    const { desk } = this;
    const { log } = one;
    const todos = todosOf(one);
    const permit = desk.permits.of(one.id);
    const isOwn = desk.runner.isRunning(one.sessionId);
    return {
      id: one.id,
      sessionId: one.sessionId,
      parentId: one.parentId,
      tool: one.tool,
      account: one.account,
      limit: log.limit,
      name: one.name,
      project: tidy(log.cwd),
      state: permit ? 'asking' : one.state,
      now: log.current,
      startedAt: log.startedAt,
      lastAt: log.lastAt,
      tests: log.tests,
      todos: { done: todos.filter(({ state }) => state === 'done').length, total: todos.length },
      files: log.files.size,
      question: one.state === 'asking' ? log.question : undefined,
      permit,
      unread: desk.mailbox.waiting(one.id),
      readAt: desk.mailbox.readAt(one.id),
      isStopping: desk.mailbox.isStopping(one.id),
      reach: reachOf(one, isOwn, desk.isConnected),
    };
  }

  look(now: number, isDemo = false): Room {
    const seen = this.sources.flatMap((source) => source.poll(now));
    const started = this.desk.runner.waiting(seen.map(({ id }) => id));
    this.found = [...seen, ...started];
    this.desk.settle(this.found);
    const agents = this.found.map((one) => this.toAgent(one));
    const alerts = alertsOf(
      this.found.map((one, i) => ({ ...one, state: agents[i]!.state })),
      now,
    );
    return {
      agents,
      alerts,
      bricks: bricksOf(this.found, alerts),
      projects: projectsOf(agents),
      accounts: this.desk.accounts.list(now),
      isConnected: this.desk.isConnected,
      starters: this.desk.runner.starters,
      isDemo,
    };
  }

  detail(id: string): AgentDetail | null {
    const one = this.find(id);
    if (!one) return null;
    const { brief, said, files, steps } = one.log;
    return {
      id,
      brief,
      said,
      todos: todosOf(one),
      files: [...files.values()].sort((a, b) => b.at - a.at),
      steps: steps.slice(-STEPS),
    };
  }
}
