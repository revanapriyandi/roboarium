// Codex (CLI, desktop and editor) keeps one "rollout" file per session, sorted by day.
import { homedir } from 'node:os';
import { join } from 'node:path';

import { todosOf } from '../log/plan.ts';
import { describeShell } from '../log/shell.ts';
import { commandOf, describeTool } from '../log/tools.ts';
import { type Followed, followRecent, inside } from './recent.ts';
import { type Source, stateBySilence } from './source.ts';

type Json = Record<string, any>;

export const codexHome = (): string => process.env.CODEX_HOME ?? join(homedir(), '.codex');

/** Newer versions run a small script, and the command is a text inside it. */
const IN_SCRIPT = /(?:cmd|command)\s*:\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/;

function inputOf(payload: Json): Json | string {
  const raw: unknown = payload.arguments ?? payload.input ?? {};
  if (typeof raw !== 'string') return raw as Json;
  try {
    return JSON.parse(raw) as Json;
  } catch {
    return IN_SCRIPT.exec(raw)?.[2] ?? raw;
  }
}

const outputOf = (output: unknown): string =>
  typeof output === 'string'
    ? output
    : Array.isArray(output)
      ? (output as Json[]).map(({ text }) => text ?? '').join('')
      : '';

/** The clean account of a step comes when it is over. It tells what the script really did. */
function completed({ log, notes }: Followed, item: Json, at: number): void {
  const id = log.lastOpenId() ?? `${item.id}`;
  if (!log.lastOpenId()) log.begin(id, at, { kind: 'run', verb: 'run' });
  if (item.type === 'CommandExecution') {
    const command = commandOf({ command: (item.command as string[] | undefined)?.at(-1) }) ?? '';
    log.correct(id, { ...describeShell(command), command });
    notes.output = item.aggregated_output ?? '';
    notes.hasFailed = Number(item.exit_code) > 0;
  }
  if (item.type === 'FileChange') {
    const paths = Object.keys(item.changes ?? {});
    log.correct(id, { ...describeTool('edit', { path: paths[0] ?? '' }), paths });
  }
  if (item.type === 'McpToolCall') {
    log.correct(id, describeTool(`mcp__${item.server}__${item.tool}`, item.arguments));
  }
  if (id === `${item.id}`) log.finish(id, at, notes.output, notes.hasFailed);
}

function event(file: Followed, payload: Json, at: number): void {
  const { log } = file;
  if (payload.type === 'task_started') log.wake(at);
  if (payload.type === 'turn_aborted') log.rest(at, true);
  if (payload.type === 'task_complete') {
    if (payload.last_agent_message) log.say(at, payload.last_agent_message);
    if (payload.error?.message) log.say(at, payload.error.message);
    log.rest(at, Boolean(payload.error));
  }
  if (payload.type !== 'item_completed') return;
  const item: Json = payload.item ?? {};
  const text = (item.content as Json[] | undefined)?.map((part) => part.text ?? '').join('\n');
  if (item.type === 'UserMessage') log.wake(at, text);
  else if (item.type === 'AgentMessage') log.say(at, text ?? '');
  else if (/^(?:CommandExecution|FileChange|McpToolCall)$/.test(item.type)) {
    completed(file, item, at);
  }
}

function response({ log, notes }: Followed, payload: Json, at: number): void {
  if (/_call$/.test(payload.type) && payload.call_id) {
    const input = inputOf(payload);
    log.begin(payload.call_id, at, describeTool(payload.name ?? 'shell', input));
    if (payload.name === 'update_plan' && typeof input === 'object')
      log.todos = todosOf(input.plan);
    [notes.output, notes.hasFailed] = ['', false];
  }
  if (/_call_output$/.test(payload.type)) {
    log.finish(payload.call_id, at, notes.output || outputOf(payload.output), notes.hasFailed);
  }
}

export function readCodexLine(file: Followed, line: Json): void {
  const at = Date.parse(line.timestamp ?? '') || 0;
  const payload: Json = line.payload ?? {};
  if (line.type === 'session_meta') {
    file.log.cwd = payload.cwd ?? '';
    file.log.touch(at);
    file.notes.id = payload.id;
    file.notes.parent = payload.source?.subagent?.thread_spawn?.parent_thread_id;
    file.notes.nick = payload.agent_nickname;
  }
  if (line.type === 'event_msg') event(file, payload, at);
  if (line.type === 'response_item') response(file, payload, at);
}

export function createCodex(home = codexHome()): Source {
  // Year, month, day: the last three days are enough for a session that still runs.
  const find = (): string[] =>
    inside(join(home, 'sessions'))
      .slice(0, 2)
      .flatMap((year) => inside(year).slice(0, 2))
      .flatMap((month) => inside(month))
      .slice(0, 3)
      .flatMap((day) => inside(day).filter((name) => name.endsWith('.jsonl')));
  const files = followRecent(find, readCodexLine);
  return {
    tool: 'codex',
    poll: (now) =>
      files(now).flatMap(({ log, notes, path }) => {
        const state = stateBySilence(log, now);
        const id: string = notes.id ?? path;
        const name: string = notes.nick ?? log.brief?.split('\n')[0]?.slice(0, 60) ?? 'Codex';
        return state
          ? [
              {
                id,
                sessionId: id,
                parentId: notes.parent,
                tool: 'codex' as const,
                name,
                state,
                log,
                account: home,
              },
            ]
          : [];
      }),
  };
}
