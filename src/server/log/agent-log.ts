// What one agent did, in the same words for every tool. The readers in `sources` fill it.
import { existsSync } from 'node:fs';

import type { Action, FileTouch, Step, TestResult, Todo } from '../../shared/types.ts';
import { absolute, within } from './paths.ts';
import { testResultOf, typeErrorsIn } from './results.ts';
import { headOf, mask, tailOf } from './secrets.ts';

const KEPT_STEPS = 400;
const LIMIT = { command: 600, output: 700, said: 6000, brief: 1500 };

export interface Began extends Action {
  command?: string;
  paths?: string[];
}

export class AgentLog {
  cwd: string;
  startedAt = 0;
  lastAt = 0;
  brief?: string;
  said?: string;
  question?: string;
  /** The allowance of the account is used up. */
  limit?: string;
  todos: Todo[] = [];
  steps: Step[] = [];
  tests?: TestResult & { at: number };
  /** The turn is over: it waits for the next message. */
  isResting = false;
  /** Somebody or something ended the turn early. */
  wasCut = false;
  readonly files = new Map<string, FileTouch>();
  /** Markdown files it writes. One of them may be its list of things to do. */
  readonly notes = new Set<string>();
  private readonly open = new Map<string, { step: Step; paths: string[] }>();

  constructor(cwd: string) {
    this.cwd = cwd;
  }

  touch(at: number): void {
    if (!at) return;
    this.startedAt ||= at;
    this.lastAt = Math.max(this.lastAt, at);
  }

  wake(at: number, prompt?: string): void {
    this.touch(at);
    this.isResting = false;
    this.wasCut = false;
    this.question = undefined;
    this.limit = undefined;
    if (prompt?.trim()) this.brief = headOf(mask(prompt.trim()), LIMIT.brief);
  }

  say(at: number, text: string): void {
    this.touch(at);
    if (text.trim()) this.said = headOf(mask(text.trim()), LIMIT.said);
  }

  rest(at: number, wasCut = false): void {
    this.touch(at);
    this.isResting = true;
    this.wasCut = wasCut;
    for (const id of [...this.open.keys()]) this.finish(id, at, '', wasCut);
  }

  begin(id: string, at: number, began: Began): void {
    this.touch(at);
    this.isResting = false;
    this.limit = undefined;
    const { paths = [], command, ...action } = began;
    const step: Step = { id, at, ...action };
    if (command) step.command = headOf(mask(command), LIMIT.command);
    this.steps.push(step);
    if (this.steps.length > KEPT_STEPS) this.steps.shift();
    this.open.set(id, { step, paths });
  }

  /** The tool only told later what it really ran. */
  correct(id: string, began: Began): void {
    const entry = this.open.get(id);
    if (!entry) return;
    const { paths = [], command, ...action } = began;
    Object.assign(entry.step, action);
    if (command) entry.step.command = headOf(mask(command), LIMIT.command);
    entry.paths = paths;
  }

  finish(id: string, at: number, output = '', failed = false): void {
    this.touch(at);
    const entry = this.open.get(id);
    if (!entry) return;
    this.open.delete(id);
    const { step, paths } = entry;
    step.end = Math.max(at, step.at);
    if (output.trim()) step.output = mask(tailOf(output.trim(), LIMIT.output));
    if (step.verb === 'test') step.tests = testResultOf(output);
    if (step.tests) this.tests = { ...step.tests, at };
    const isBad = step.tests
      ? step.tests.failed > 0
      : step.verb === 'types' && typeErrorsIn(output);
    if (failed || isBad) step.failed = true;
    for (const path of paths) this.wrote(path, at);
  }

  private wrote(path: string, at: number): void {
    const full = absolute(path, this.cwd);
    if (!existsSync(full)) return;
    const known = this.files.get(full);
    const short = within(full, this.cwd);
    this.files.set(full, { path: short, full, count: (known?.count ?? 0) + 1, at });
    if (/\.md$/i.test(full)) this.notes.add(full);
  }

  /** The step under way, or thinking about the next one. */
  get current(): Action & { since: number } {
    const entry = [...this.open.values()].pop();
    if (!entry) return { kind: 'think', verb: 'think', since: this.lastAt };
    const { kind, verb, target, at } = entry.step;
    return { kind, verb, target, since: at };
  }

  get isBusyWithTool(): boolean {
    return this.open.size > 0;
  }

  lastOpenId(): string | undefined {
    return [...this.open.keys()].pop();
  }
}
