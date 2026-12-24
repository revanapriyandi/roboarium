// Where Claude Code keeps its sessions. The same on Windows, macOS and Linux.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

import { parse } from '../log/tail.ts';

export const claudeHome = (): string => process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude');

export interface Running {
  sessionId: string;
  cwd: string;
  name?: string;
  status?: string;
}

function isAlive(pid: number): boolean {
  try {
    return process.kill(pid, 0);
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

const list = (folder: string): string[] => {
  try {
    return readdirSync(folder);
  } catch {
    return [];
  }
};

/** Null when this version of Claude Code does not keep a list of running sessions. */
export function runningSessions(home: string): Map<string, Running> | null {
  const folder = join(home, 'sessions');
  if (!existsSync(folder)) return null;
  const running = new Map<string, Running>();
  for (const file of list(folder).filter((name) => /^\d+\.json$/.test(name))) {
    try {
      const entry = parse(readFileSync(join(folder, file), 'utf8'));
      if (entry?.sessionId && isAlive(Number(entry.pid))) {
        running.set(entry.sessionId, entry as unknown as Running);
      }
    } catch {
      // It was being written, or is gone already. The next look will tell.
    }
  }
  return running;
}

export interface Transcript {
  sessionId: string;
  path: string;
  at: number;
}

export function transcripts(home: string): Transcript[] {
  const root = join(home, 'projects');
  return list(root).flatMap((project) =>
    list(join(root, project))
      .filter((name) => name.endsWith('.jsonl') && !name.startsWith('agent-'))
      .flatMap((name) => {
        const path = join(root, project, name);
        try {
          return [{ sessionId: basename(name, '.jsonl'), path, at: statSync(path).mtimeMs }];
        } catch {
          return [];
        }
      }),
  );
}

/** Helpers of a session: agents it started itself, and those of its workflows. */
export function helperFiles(transcript: string): string[] {
  const folder = join(transcript.replace(/\.jsonl$/, ''), 'subagents');
  try {
    return readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((name) =>
      join(folder, name),
    );
  } catch {
    return [];
  }
}

export function readJson(path: string): Record<string, any> | null {
  try {
    return parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}
