import type { State, Tool } from '../../shared/types.ts';
import type { AgentLog } from '../log/agent-log.ts';

/** One agent, as the reader of its tool sees it. */
export interface Found {
  id: string;
  sessionId: string;
  parentId?: string;
  tool: Tool;
  name: string;
  /** What its user set it up for. Left out for the usual helpers of a tool. */
  role?: string;
  state: State;
  log: AgentLog;
  /** Another window still has this session open. */
  isOpen?: boolean;
  /** The settings folder of its account, and the file it writes. */
  account?: string;
  transcript?: string;
}

/** To support another tool, write one of these and add it to `index.ts`. */
export interface Source {
  tool: Tool;
  /** Called a few times per second, so it only reads what is new. */
  poll: (now: number) => Found[];
}

export const MINUTE = 60_000;

/** Without a list of running programs, silence is the only sign that an agent is gone. */
export function stateBySilence(log: AgentLog, now: number, isClosed = false): State | null {
  const silence = now - log.lastAt;
  if (isClosed) return silence < 10 * MINUTE ? 'done' : null;
  if (log.isResting) return silence < 30 * MINUTE ? (log.wasCut ? 'stopped' : 'idle') : null;
  if (silence < 10 * MINUTE || (log.isBusyWithTool && silence < 45 * MINUTE)) return 'working';
  return silence < 30 * MINUTE ? 'stopped' : null;
}
