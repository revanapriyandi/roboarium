// Everything that goes from the room to the agents passes this desk.
import { Accounts } from '../accounts/accounts.ts';
import { copySession } from '../accounts/copy-session.ts';
import { BadRequest } from '../bad-request.ts';
import type { Found } from '../sources/source.ts';
import { isConnected, setConnected } from './connect.ts';
import { Mailbox } from './mailbox.ts';
import { Permits } from './permits.ts';
import type { Mode, Runner } from './runner.ts';

export class Desk {
  readonly mailbox = new Mailbox();
  readonly permits = new Permits();
  readonly runner: Runner;
  readonly accounts: Accounts;
  isConnected = isConnected();

  constructor(runner: Runner) {
    this.runner = runner;
    this.accounts = new Accounts(runner.programs);
  }

  connect(shouldConnect: boolean): void {
    setConnected(shouldConnect);
    this.isConnected = isConnected();
  }

  /** Returns the id of the agent that will read it. */
  message(one: Found, text: string, mode: Mode): string {
    const isOver = one.log.isResting && one.state !== 'watching';
    if (!isOver && one.state !== 'stopped') {
      this.mailbox.send(one.id, text);
      return one.id;
    }
    // Two programs must never write to one session. While its window is open, a copy goes on.
    const resume = { id: one.sessionId, isCopy: one.tool === 'claude' && Boolean(one.isOpen) };
    const { tool, account } = one;
    return this.runner.start({ tool, account, cwd: one.log.cwd, text, mode, resume });
  }

  /** Another account goes on where this session is. The first one must have stopped by then. */
  takeOver(one: Found, account: string, text: string, mode: Mode): string {
    const { transcript, sessionId, tool, log } = one;
    if (tool !== 'claude' || !transcript) throw new BadRequest('Only sessions of Claude Code');
    if (!log.isResting && one.state !== 'stopped') throw new BadRequest('Stop it first');
    const others = this.accounts.list(Date.now()).filter((other) => other.tool === tool);
    if (!others.some(({ id, isReady }) => id === account && isReady)) {
      throw new BadRequest('This account is not signed in');
    }
    const id = copySession(transcript, sessionId, account);
    const resume = { id, isCopy: false, wasOtherAccount: true };
    return this.runner.start({ tool, account, cwd: log.cwd, text, mode, resume });
  }

  stop(one: Found): void {
    this.permits.close(one.id);
    // A helper lives inside the program of its session, so only the hook can stop it alone.
    if (one.parentId || !this.runner.stop(one.sessionId)) this.mailbox.stop(one.id);
  }

  settle(found: Found[]): void {
    for (const { id, log } of found) this.permits.settle(id, log.lastAt);
  }
}
