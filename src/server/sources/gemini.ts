// Gemini CLI writes a message when it is complete, with the tools it used.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import { describeTool } from '../log/tools.ts';
import { type Followed, followRecent, inside } from './recent.ts';
import { type Source, stateBySilence } from './source.ts';

type Json = Record<string, any>;

export const geminiHome = (): string => join(process.env.GEMINI_CLI_HOME ?? homedir(), '.gemini');

const textOf = (content: unknown): string =>
  typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? (content as Json[]).map(({ text }) => text ?? '').join('\n')
      : '';

function rootOf(path: string): string {
  try {
    return readFileSync(join(dirname(dirname(path)), '.project_root'), 'utf8').trim();
  } catch {
    return '';
  }
}

export function readGeminiLine({ path, log, notes }: Followed, line: Json): void {
  if (line.sessionId) {
    notes.id = line.sessionId;
    log.cwd = rootOf(path);
  }
  const at = Date.parse(line.timestamp ?? '') || 0;
  if (line.type === 'user') {
    const text = textOf(line.content);
    log.wake(at, text.startsWith('<') ? undefined : text);
  }
  if (line.type === 'info' && /cancel/i.test(textOf(line.content))) log.rest(at, true);
  if (line.type !== 'gemini') return;
  const calls = (line.toolCalls as Json[] | undefined) ?? [];
  for (const call of calls) {
    // The same message is written again when its tools are done.
    if (log.steps.some(({ id }) => id === call.id)) continue;
    log.begin(call.id, at, describeTool(call.name ?? '', call.args));
    const end = Date.parse(call.timestamp ?? '') || at;
    log.finish(call.id, end, textOf(call.resultDisplay), call.status === 'error');
  }
  const text = textOf(line.content);
  if (text) log.say(at, text);
  if (!calls.length && text) log.rest(at);
}

export function createGemini(home = geminiHome()): Source {
  const find = (): string[] =>
    inside(join(home, 'tmp')).flatMap((project) =>
      inside(join(project, 'chats')).filter((name) => name.endsWith('.jsonl')),
    );
  const files = followRecent(find, readGeminiLine);
  return {
    tool: 'gemini',
    poll: (now) =>
      files(now).flatMap(({ log, notes, path }) => {
        const state = stateBySilence(log, now);
        const id: string = notes.id ?? path;
        const name = log.brief?.split('\n')[0]?.slice(0, 60) ?? 'Gemini';
        return state ? [{ id, sessionId: id, tool: 'gemini' as const, name, state, log }] : [];
      }),
  };
}
