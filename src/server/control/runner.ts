// Starts agents with a task, and goes on with sessions that are over.
import type { ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';

import type { Tool } from '../../shared/types.ts';
import { environmentFor } from '../accounts/accounts.ts';
import { AgentLog } from '../log/agent-log.ts';
import { parse } from '../log/tail.ts';
import type { Found } from '../sources/source.ts';
import { end, findProgram, start } from './programs.ts';

export type Mode = 'look' | 'edit';

export interface Task {
  tool: Tool;
  cwd: string;
  text: string;
  mode: Mode;
  /** The session to go on with. `isCopy` leaves the original as it is. */
  resume?: { id: string; isCopy: boolean; wasOtherAccount?: boolean };
  /** The settings folder of the account of Claude Code. */
  account?: string;
}

interface Run {
  id: string;
  tool: Tool;
  child: ChildProcess;
  log: AgentLog;
  isRunning: boolean;
  wasStopped: boolean;
  name: string;
}

const CLAUDE_MODES: Record<Mode, string> = { look: 'plan', edit: 'acceptEdits' };
const CODEX_MODES: Record<Mode, string> = { look: 'read-only', edit: 'workspace-write' };

export class Runner {
  private readonly runs = new Map<string, Run>();
  private readonly programs: Partial<Record<Tool, string>> = {};
  private readonly settingsFile: string;

  get claude(): string | null {
    return this.programs.claude ?? null;
  }

  constructor(settingsFile: string) {
    this.settingsFile = settingsFile;
    for (const tool of ['claude', 'codex'] as const) {
      const program = findProgram(tool);
      if (program) this.programs[tool] = program;
    }
  }

  get starters(): Tool[] {
    return Object.keys(this.programs) as Tool[];
  }

  isRunning(sessionId: string): boolean {
    return this.runs.get(sessionId)?.isRunning ?? false;
  }

  /** Null for a session that was not started here. */
  isKept(sessionId: string): boolean | null {
    return this.runs.get(sessionId)?.isRunning ?? null;
  }

  private claudeArgs({ mode, resume }: Task, id: string): string[] {
    const session = !resume
      ? ['--session-id', id]
      : resume.isCopy
        ? ['--resume', resume.id, '--fork-session', '--session-id', id]
        : ['--resume', resume.id];
    return [
      '-p',
      '--output-format',
      'json',
      '--permission-mode',
      CLAUDE_MODES[mode],
      '--settings',
      this.settingsFile,
      ...session,
      ...(resume?.wasOtherAccount ? ['--allow-account-switch'] : []),
    ];
  }

  private codexArgs({ mode, resume }: Task): string[] {
    const options = ['--json', '--skip-git-repo-check', '-s', CODEX_MODES[mode]];
    return resume ? ['exec', ...options, 'resume', resume.id, '-'] : ['exec', ...options, '-'];
  }

  start(task: Task): string {
    const program = this.programs[task.tool];
    if (!program) throw new Error(`${task.tool} is not installed`);
    const isSame = task.resume && !task.resume.isCopy;
    const id = isSame ? task.resume!.id : randomUUID();
    if (this.isRunning(id)) throw new Error('This session is already running');
    const args = task.tool === 'codex' ? this.codexArgs(task) : this.claudeArgs(task, id);
    const log = new AgentLog(task.cwd);
    log.wake(Date.now(), task.text);
    const env = task.account ? environmentFor(task.account) : process.env;
    const child = start(program, args, { cwd: task.cwd, env, task: task.text });
    const name = task.text.split('\n')[0]!.slice(0, 60);
    const run: Run = { id, tool: task.tool, child, log, name, isRunning: true, wasStopped: false };
    this.runs.set(id, run);
    this.watch(run);
    return id;
  }

  private watch(run: Run): void {
    let [printed, complained] = ['', ''];
    run.child.stdout?.on('data', (chunk: Buffer) => {
      printed = (printed + chunk.toString()).slice(-20_000);
      // Codex says only now which session this is.
      const id = parse(printed.split('\n')[0] ?? '')?.thread_id as string | undefined;
      if (id && id !== run.id) {
        this.runs.delete(run.id);
        run.id = id;
        this.runs.set(id, run);
      }
    });
    run.child.stderr?.on('data', (chunk: Buffer) => {
      complained = (complained + chunk.toString()).slice(-2_000);
    });
    const finish = (hasFailed: boolean, reason: string): void => {
      run.isRunning = false;
      const said = parse(printed.trim().split('\n').pop() ?? '')?.result as string | undefined;
      run.log.say(Date.now(), said || reason);
      run.log.rest(Date.now(), hasFailed || run.wasStopped);
    };
    run.child.on('error', (error) => finish(true, error.message));
    run.child.on('close', (code) => finish(code !== 0, complained));
  }

  stop(id: string): boolean {
    const run = this.runs.get(id);
    if (!run?.isRunning) return false;
    run.wasStopped = true;
    end(run.child);
    return true;
  }

  /** Runs that have not written a transcript yet, or never will because they failed at once. */
  waiting(seen: string[]): Found[] {
    return [...this.runs.values()]
      .filter(({ id }) => !seen.includes(id))
      .map(({ id, tool, name, log, isRunning }) => ({
        id,
        sessionId: id,
        tool,
        name,
        log,
        state: isRunning ? 'working' : log.wasCut ? 'stopped' : 'done',
      }));
  }
}
