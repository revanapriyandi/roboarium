// Plays one made-up agent: writes the same transcript that Claude Code would write.
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import type { Desk } from '../control/desk.ts';
import { answerHook } from '../control/hooks.ts';
import type { Move, Part } from './script.ts';

const THINKING = [900, 2600] as const;
const between = ([from, to]: readonly [number, number]): number =>
  from + Math.random() * (to - from);
const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

export class Player {
  private readonly file: string;
  private readonly cwd: string;
  private readonly sessionId: string;
  private readonly agentId?: string;
  private count = 0;
  isStopped = false;

  constructor(file: string, cwd: string, sessionId: string, agentId?: string) {
    [this.file, this.cwd, this.sessionId, this.agentId] = [file, cwd, sessionId, agentId];
    mkdirSync(dirname(file), { recursive: true });
  }

  private write(type: 'user' | 'assistant', content: unknown, more = {}): void {
    const { cwd, sessionId } = this;
    const line = { type, cwd, sessionId, timestamp: new Date().toISOString() };
    const message = { role: type, content, ...more };
    appendFileSync(this.file, `${JSON.stringify({ ...line, message })}\n`);
  }

  ask(text: string): void {
    this.write('user', text);
  }

  say(text: string, isEnd = false): void {
    this.write('assistant', [{ type: 'text', text }], isEnd ? { stop_reason: 'end_turn' } : {});
  }

  begin(tool: string, input: Record<string, unknown>): string {
    const id = `${this.agentId ?? this.sessionId}-${this.count++}`;
    const { file_path: path } = input;
    const full = typeof path === 'string' ? { ...input, file_path: join(this.cwd, path) } : input;
    this.write('assistant', [{ type: 'tool_use', id, name: tool, input: full }]);
    return id;
  }

  finish(id: string, output = '', failed = false): void {
    this.write('user', [
      { type: 'tool_result', tool_use_id: id, content: output, is_error: failed },
    ]);
  }

  plan(todos: string[], done: number): void {
    const items = todos.map((content, i) => ({
      content,
      status: i < done ? 'completed' : i === done ? 'in_progress' : 'pending',
    }));
    this.finish(this.begin('TodoWrite', { todos: items }));
  }

  private async move(desk: Desk, { tool, input, takes, output, failed }: Move): Promise<void> {
    const id = this.begin(tool, input);
    await pause(takes * 1000);
    if (tool === 'Edit') writeFileSync(join(this.cwd, String(input.file_path)), String(Date.now()));
    this.finish(id, output, failed);
    const event = { session_id: this.sessionId, agent_id: this.agentId };
    const answer = await answerHook(desk, { ...event, hook_event_name: 'PostToolUse' }, Date.now());
    if (answer.continue === false) {
      this.ask('[Request interrupted by user]');
      this.isStopped = true;
    }
    if (answer.hookSpecificOutput) this.say('Understood, I will take that into account.');
  }

  async play(desk: Desk, { brief, todos, moves }: Part, rounds = Infinity): Promise<void> {
    this.ask(brief);
    for (let round = 0; round < rounds && !this.isStopped; round++) {
      this.plan(todos, round % todos.length);
      for (const move of moves) {
        await pause(between(THINKING));
        await this.move(desk, move);
        if (this.isStopped) return;
      }
    }
    this.say('Done. Everything on the list works, and the tests pass.', true);
  }
}
