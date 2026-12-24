// Questions for permission. The hook of the agent waits here until somebody answers.
import { randomUUID } from 'node:crypto';

import type { Permit } from '../../shared/types.ts';
import { headOf, mask } from '../log/secrets.ts';
import { commandOf, describeTool } from '../log/tools.ts';

export type Answer = 'allow' | 'deny' | null;

interface Open {
  permit: Permit;
  since: number;
  answer?: (answer: Answer) => void;
}

const toPermit = (tool: string, input: Record<string, any>, canAnswer: boolean): Permit => {
  const { kind, verb, target } = describeTool(tool, input);
  const command = commandOf(input) ?? (JSON.stringify(input) || '');
  return {
    id: randomUUID(),
    action: { kind, verb, target },
    command: headOf(mask(command), 600),
    canAnswer,
  };
};

export class Permits {
  private readonly open = new Map<string, Open>();

  of(id: string): Permit | undefined {
    return this.open.get(id)?.permit;
  }

  /** Only shows the question. The window of the agent asks it too, and gets the answer. */
  notice(id: string, tool: string, input: Record<string, any>, now: number): void {
    this.open.set(id, { permit: toPermit(tool, input, false), since: now });
  }

  ask(id: string, tool: string, input: Record<string, any>, now: number): Promise<Answer> {
    this.close(id);
    return new Promise((answer) => {
      this.open.set(id, { permit: toPermit(tool, input, true), since: now, answer });
    });
  }

  answer(id: string, permitId: string, answer: Answer): boolean {
    const entry = this.open.get(id);
    if (!entry?.answer || entry.permit.id !== permitId) return false;
    this.open.delete(id);
    entry.answer(answer);
    return true;
  }

  close(id: string): void {
    this.open.get(id)?.answer?.(null);
    this.open.delete(id);
  }

  /** The agent went on, so somebody answered in its own window. */
  settle(id: string, lastAt: number): void {
    const entry = this.open.get(id);
    if (entry && !entry.answer && lastAt > entry.since + 1500) this.open.delete(id);
  }
}
