// To support another tool, write a reader and add it here.
import type { State } from '../../shared/types.ts';
import type { Desk } from '../control/desk.ts';
import { createClaude } from './claude.ts';
import { createCodex } from './codex.ts';
import { createCopilot } from './copilot.ts';
import { createGemini } from './gemini.ts';
import { createOpenCode } from './opencode.ts';
import type { Found, Source } from './source.ts';

/** A reader that stumbles must not take the others down with it. */
function careful(source: Source): Source {
  let last: ReturnType<Source['poll']> = [];
  let hasComplained = false;
  return {
    tool: source.tool,
    poll: (now) => {
      try {
        last = source.poll(now);
      } catch (error) {
        if (!hasComplained) console.error(`Roboarium cannot read ${source.tool}:`, error);
        hasComplained = true;
      }
      return last;
    },
  };
}

const isOver = (state: State): boolean => state === 'done' || state === 'stopped';

/** A reader for every account of a tool, also for those that are added later. */
function forAccounts(homes: () => string[], make: (home: string) => Source) {
  const sources = new Map<string, Source>();
  return (now: number): Found[][] =>
    homes().map((home) => {
      const source = sources.get(home) ?? make(home);
      sources.set(home, source);
      return source.poll(now);
    });
}

function createAllCodex({ accounts }: Desk): Source {
  const look = forAccounts(() => accounts.homes('codex'), createCodex);
  return { tool: 'codex', poll: (now) => look(now).flat() };
}

function createAllClaude({ runner, accounts }: Desk): Source {
  const look = forAccounts(
    () => accounts.homes('claude'),
    (home) => createClaude(home, (id) => runner.isKept(id)),
  );
  return {
    tool: 'claude',
    poll: (now) => {
      const all = look(now);
      // Every account shows its last session when it is quiet. One quiet account is enough.
      const busy = all.filter((found) =>
        found.some(({ state, sessionId }) => !isOver(state) || runner.isKept(sessionId) !== null),
      );
      return (busy.length ? busy : all).flat();
    },
  };
}

export const createSources = (desk: Desk): Source[] =>
  [
    createAllClaude(desk),
    createAllCodex(desk),
    createCopilot(),
    createGemini(),
    createOpenCode(),
  ].map(careful);
