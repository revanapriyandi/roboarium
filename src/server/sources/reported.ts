// Any other tool can appear in the room by telling what it does. See docs/other-tools.md.
import type { State, Verb } from '../../shared/types.ts';
import { AgentLog } from '../log/agent-log.ts';
import { kindOf } from '../log/kinds.ts';
import { type Found, MINUTE, type Source } from './source.ts';

const STATES: State[] = ['working', 'asking', 'idle', 'done', 'stopped'];
const VERBS: Verb[] = ['edit', 'read', 'search', 'web', 'git', 'test', 'types', 'lint', 'browser'];
const MORE: Verb[] = ['build', 'install', 'serve', 'commit', 'push', 'run', 'think', 'plan'];
const LIMIT = 40;

export interface Report {
  id: string;
  name: string;
  cwd: string;
  state: State;
  verb: Verb;
  target?: string;
  files: string[];
  said?: string;
}

const text = (value: unknown, limit: number): string =>
  typeof value === 'string' ? value.trim().slice(0, limit) : '';

/** Null when it is not a usable report. It comes from outside, so nothing is taken on trust. */
export function toReport(body: Record<string, unknown>): Report | null {
  const [id, cwd] = [text(body.id, 80), text(body.cwd, 400)];
  const state = (body.state ?? 'working') as State;
  const verb = (body.verb ?? 'think') as Verb;
  if (!id || !cwd || !STATES.includes(state) || ![...VERBS, ...MORE].includes(verb)) return null;
  const files = Array.isArray(body.files) ? body.files.map((file) => text(file, 400)) : [];
  return {
    id: `other-${id}`,
    cwd,
    state,
    verb,
    files: files.filter(Boolean).slice(0, 50),
    name: text(body.name, 60) || id,
    target: text(body.target, 60) || undefined,
    said: text(body.said, 6000) || undefined,
  };
}

export function createReported(): Source & { take: (report: Report, now: number) => boolean } {
  const known = new Map<string, Found>();
  let count = 0;
  return {
    tool: 'other',
    take: (report, now) => {
      if (!known.has(report.id) && known.size >= LIMIT) return false;
      const { id, name, cwd, state, verb, target } = report;
      const log = known.get(id)?.log ?? new AgentLog(cwd);
      const open = log.lastOpenId();
      if (open) log.finish(open, now);
      if (report.said) log.say(now, report.said);
      if (state === 'working') {
        const step = `${id}-${count++}`;
        log.begin(step, now, { kind: kindOf(verb), verb, target, paths: report.files });
      } else log.rest(now, state === 'stopped');
      known.set(id, { id, sessionId: id, tool: 'other', name, state, log });
      return true;
    },
    poll: (now) => {
      for (const [id, { log }] of known) if (now - log.lastAt > 30 * MINUTE) known.delete(id);
      return [...known.values()];
    },
  };
}
