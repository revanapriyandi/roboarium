// Reads the lines of a Claude Code transcript into an AgentLog.
import type { AgentLog } from '../log/agent-log.ts';
import { applyPlan, todosOf } from '../log/plan.ts';
import { describeTool } from '../log/tools.ts';

type Json = Record<string, any>;

const textOf = (content: unknown): string => {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return (content as Json[])
    .map((block) => (typeof block.text === 'string' ? block.text : ''))
    .filter(Boolean)
    .join('\n');
};

const questionIn = (input: Json): string | undefined =>
  (input.questions as Json[] | undefined)?.map(({ question }) => question).join('\n') ??
  (typeof input.plan === 'string' ? input.plan : undefined);

/** A list, or a single item that is added or changed. */
function follow(log: AgentLog, name: string, input: Json): void {
  if (name === 'TodoWrite') log.todos = todosOf(input.todos);
  if (name.endsWith('update_plan')) log.todos = applyPlan(log.todos, input);
  if (name === 'TaskCreate') log.todos.push(...todosOf([{ ...input, status: 'pending' }]));
  if (name === 'TaskUpdate') {
    const todo = log.todos[Number(input.taskId) - 1];
    if (todo && input.status) todo.state = todosOf([input])[0]!.state;
  }
  if (name === 'AskUserQuestion' || name === 'ExitPlanMode') log.question = questionIn(input);
  if (name.endsWith('wrap_up') && input.ask) log.question = String(input.ask);
}

function assistant(log: AgentLog, line: Json, at: number): void {
  const message: Json = line.message;
  log.touch(at);
  if (line.isApiErrorMessage) {
    log.say(at, textOf(message.content));
    log.rest(at, true);
    if (line.error === 'rate_limit') log.limit = textOf(message.content);
    return;
  }
  for (const block of (message.content as Json[] | undefined) ?? []) {
    if (block.type === 'text') log.say(at, block.text);
    if (block.type !== 'tool_use') continue;
    log.begin(block.id, at, describeTool(block.name, block.input));
    follow(log, block.name, block.input ?? {});
  }
  if (message.stop_reason === 'end_turn') log.rest(at);
}

/** Workflows put a note of their own in front of the task. */
export function briefOf(text: string): string {
  const task = text.split(/\bYOUR TASK:\s*/).pop()!;
  return task.replace(/^\[Workflow harness[^\]]*\][^\n]*\n+/, '').trim();
}

function user(log: AgentLog, line: Json, at: number): void {
  const content = line.message?.content;
  const results = Array.isArray(content)
    ? (content as Json[]).filter(({ type }) => type === 'tool_result')
    : [];
  for (const result of results) {
    log.finish(result.tool_use_id, at, textOf(result.content), result.is_error === true);
  }
  if (results.length) return;
  const text = textOf(content).trim();
  if (text.startsWith('[Request interrupted')) log.rest(at, true);
  // Notes of the program itself start with a tag. They wake the agent, but are not the task.
  else if (text) log.wake(at, line.isMeta || text.startsWith('<') ? undefined : briefOf(text));
}

export function readClaudeLine(log: AgentLog, line: Json): void {
  const at = Date.parse(line.timestamp ?? '') || 0;
  if (line.type === 'assistant' && line.message) assistant(log, line, at);
  if (line.type === 'user' && line.message) user(log, line, at);
}
