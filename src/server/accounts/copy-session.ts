// Gives a session to another account: a copy of its transcript under a new id. The original stays
// as it is, so nothing is lost when the other account cannot go on.
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

export function copySession(transcript: string, sessionId: string, home: string): string {
  const id = randomUUID();
  const folder = join(home, 'projects', basename(dirname(transcript)));
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const text = readFileSync(transcript, 'utf8');
  // Half a line at the end belongs to a program that is still writing.
  const whole = text.slice(0, text.lastIndexOf('\n') + 1);
  const copy = whole.replaceAll(`"sessionId":"${sessionId}"`, `"sessionId":"${id}"`);
  writeFileSync(join(folder, `${id}.jsonl`), copy, { mode: 0o600 });
  return id;
}
