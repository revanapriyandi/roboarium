// What somebody who looks after several agents wants to hear about, before it costs an hour.
import type { Alert, Step } from '../../shared/types.ts';
import { type Found, MINUTE } from '../sources/source.ts';

const LIMITS = { conflict: 30 * MINUTE, tool: 12 * MINUTE, thought: 6 * MINUTE, tries: 3 };
const CHECKS = new Set(['test', 'types', 'build']);

/** How often the same check failed in a row, up to now. */
export function failuresInARow(steps: Step[]): number {
  const checks = steps.filter(({ verb, end }) => end && CHECKS.has(verb));
  const verb = checks.at(-1)?.verb;
  let count = 0;
  for (const step of checks.reverse()) {
    if (step.verb !== verb) continue;
    if (!step.failed) break;
    count += 1;
  }
  return count;
}

function conflictsOf(working: Found[], now: number): Alert[] {
  const writers = new Map<string, { path: string; at: number; ids: string[] }>();
  for (const { id, log } of working) {
    for (const { full, path, at } of log.files.values()) {
      if (now - at > LIMITS.conflict) continue;
      const entry = writers.get(full) ?? { path, at, ids: [] };
      entry.ids.push(id);
      entry.at = Math.max(entry.at, at);
      writers.set(full, entry);
    }
  }
  return [...writers]
    .filter(([, { ids }]) => ids.length > 1)
    .map(([full, { path, at, ids }]) => ({
      id: `conflict:${full}`,
      type: 'conflict' as const,
      path,
      at,
      agentIds: ids,
    }));
}

export function alertsOf(found: Found[], now: number): Alert[] {
  const working = found.filter(({ state }) => state === 'working');
  const single = (type: Alert['type'], { id, log }: Found, count?: number): Alert => ({
    id: `${type}:${id}`,
    type,
    agentIds: [id],
    count,
    at: log.lastAt,
  });
  const loops = working.flatMap((one) => {
    const count = failuresInARow(one.log.steps);
    return count >= LIMITS.tries ? [single('loop', one, count)] : [];
  });
  const silent = working.filter(({ log }) => {
    const quiet = now - (log.isBusyWithTool ? log.current.since : log.lastAt);
    return quiet > (log.isBusyWithTool ? LIMITS.tool : LIMITS.thought);
  });
  const limited = found.filter(({ log, parentId }) => log.limit && !parentId);
  return [
    ...limited.map((one) => single('limit', one)),
    ...found.filter(({ state }) => state === 'asking').map((one) => single('question', one)),
    ...conflictsOf(working, now),
    ...loops,
    ...silent.map((one) => single('silent', one)),
  ];
}
