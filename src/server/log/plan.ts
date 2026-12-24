// The to-do lists of the agents, each written down in its own way.
import { readFileSync, statSync } from 'node:fs';

import type { Todo } from '../../shared/types.ts';
import { baseName } from './paths.ts';

type Item = Record<string, any>;

const STATES: Record<string, Todo['state']> = {
  completed: 'done',
  done: 'done',
  in_progress: 'doing',
  pending: 'todo',
};

export const todosOf = (items: unknown): Todo[] =>
  (Array.isArray(items) ? (items as Item[]) : []).map((item) => ({
    text: String(item.content ?? item.step ?? item.description ?? item.subject ?? ''),
    state: STATES[String(item.status)] ?? 'todo',
  }));

const move = (todos: Todo[], index: number, state: Todo['state']): void => {
  const todo = todos[index];
  if (todo) todo.state = state;
};

/** A whole new list, or only the step from one item to the next. */
export function applyPlan(todos: Todo[], input: Item): Todo[] {
  if (Array.isArray(input.items)) return todosOf(input.items);
  const next = todos.map((todo) => ({ ...todo }));
  for (const number of (input.done as number[] | undefined) ?? []) move(next, number - 1, 'done');
  if (input.start) move(next, Number(input.start) - 1, 'doing');
  if (input.advance) {
    move(
      next,
      next.findIndex(({ state }) => state === 'doing'),
      'done',
    );
    move(
      next,
      next.findIndex(({ state }) => state === 'todo'),
      'doing',
    );
  }
  return next;
}

const BOX = /^\s*[-*] \[([ xX~-])\]\s+(.+)$/gm;
const seen = new Map<string, { at: number; todos: Todo[] }>();

export function checklistIn(markdown: string): Todo[] {
  return [...markdown.matchAll(BOX)].map(([, mark, text]) => ({
    text: text!.split(' :: ')[0]!.trim(),
    state: /x/i.test(mark!) ? 'done' : mark === ' ' ? 'todo' : 'doing',
  }));
}

function checklistAt(path: string): Todo[] {
  try {
    const at = statSync(path).mtimeMs;
    const known = seen.get(path);
    if (known?.at === at) return known.todos;
    const todos = checklistIn(readFileSync(path, 'utf8'));
    seen.set(path, { at, todos });
    return todos;
  } catch {
    return [];
  }
}

/** Many agents keep a Markdown file with boxes to tick. The one with its own name wins. */
export function checklistOf(notes: Iterable<string>, name: string): Todo[] {
  const lists = [...notes].map((path) => ({ path, todos: checklistAt(path) }));
  const filled = lists.filter(({ todos }) => todos.length > 1);
  const own = filled.find(({ path }) => baseName(path).replace(/\.md$/i, '') === name);
  return (own ?? filled.at(-1))?.todos ?? [];
}
