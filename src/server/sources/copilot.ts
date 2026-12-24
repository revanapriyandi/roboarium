// GitHub Copilot CLI writes every event of a session to one file.
import { homedir } from 'node:os';
import { join } from 'node:path';

import { describeTool } from '../log/tools.ts';
import { type Followed, followRecent, inside } from './recent.ts';
import { type Source, stateBySilence } from './source.ts';

type Json = Record<string, any>;

export const copilotHome = (): string => process.env.COPILOT_HOME ?? join(homedir(), '.copilot');

export function readCopilotLine({ log, notes }: Followed, line: Json): void {
  const at = Date.parse(line.timestamp ?? '') || 0;
  const data: Json = line.data ?? {};
  log.touch(at);
  switch (line.type) {
    case 'session.start':
      log.cwd = data.context?.cwd ?? '';
      notes.id = data.sessionId;
      break;
    case 'user.message':
      log.wake(at, data.content);
      break;
    case 'assistant.message':
      if (data.content) log.say(at, data.content);
      notes.hasMore = data.toolRequests?.length > 0;
      break;
    case 'assistant.turn_end':
      if (!notes.hasMore) log.rest(at);
      break;
    case 'tool.execution_start':
      log.begin(data.toolCallId, at, describeTool(data.toolName ?? '', data.arguments));
      break;
    case 'tool.execution_complete':
      log.finish(data.toolCallId, at, data.result?.content ?? '', data.success === false);
      break;
    case 'abort':
      log.rest(at, true);
      break;
    case 'session.shutdown':
      notes.isClosed = true;
      log.rest(at);
  }
}

export function createCopilot(home = copilotHome()): Source {
  const find = (): string[] =>
    inside(join(home, 'session-state')).map((folder) => join(folder, 'events.jsonl'));
  const files = followRecent(find, readCopilotLine);
  return {
    tool: 'copilot',
    poll: (now) =>
      files(now).flatMap(({ log, notes, path }) => {
        const state = stateBySilence(log, now, notes.isClosed);
        const id: string = notes.id ?? path;
        const name = log.brief?.split('\n')[0]?.slice(0, 60) ?? 'Copilot';
        return state ? [{ id, sessionId: id, tool: 'copilot' as const, name, state, log }] : [];
      }),
  };
}
