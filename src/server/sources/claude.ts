import {
  claudeHome,
  type Running,
  runningSessions,
  type Transcript,
  transcripts,
} from './claude-files.ts';
import { ClaudeSession } from './claude-session.ts';
import { type Found, MINUTE, type Source } from './source.ts';

const LOOK_FOR_SESSIONS = 2000;
const RECENT = 10 * MINUTE;

/** `isKept` names the sessions that this program started: true while they run. */
export function createClaude(
  home = claudeHome(),
  isKept: (sessionId: string) => boolean | null = () => null,
): Source {
  const sessions = new Map<string, ClaudeSession>();
  let files: Transcript[] = [];
  let running: Map<string, Running> | null = null;
  let lookedAt = 0;

  /** The sessions that run. When none does, the last one, so that you see how it ended. */
  const chosen = (now: number): Transcript[] => {
    const alive = files.filter(
      ({ sessionId, at }) =>
        isKept(sessionId) !== null ||
        (running ? running.has(sessionId) || now - at < MINUTE : now - at < RECENT),
    );
    if (alive.length) return alive;
    const last = files.reduce<Transcript | null>((a, b) => (a && a.at > b.at ? a : b), null);
    return last && now - last.at < 24 * 60 * MINUTE ? [last] : [];
  };

  return {
    tool: 'claude',
    poll: (now): Found[] => {
      if (now - lookedAt > LOOK_FOR_SESSIONS) {
        lookedAt = now;
        files = transcripts(home);
        running = runningSessions(home);
      }
      const shown = chosen(now);
      for (const id of sessions.keys()) {
        if (!shown.some(({ sessionId }) => sessionId === id)) sessions.delete(id);
      }
      return shown.flatMap(({ sessionId, path, at }) => {
        const entry = running?.get(sessionId) ?? null;
        const session =
          sessions.get(sessionId) ?? new ClaudeSession(sessionId, path, home, entry?.cwd);
        sessions.set(sessionId, session);
        const isFresh = running ? entry !== null || now - at < MINUTE : now - at < RECENT;
        const isAlive = isKept(sessionId) ?? isFresh;
        return session.poll(now, entry, isAlive, isKept(sessionId) === true);
      });
    },
  };
}
