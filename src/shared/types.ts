// What the server tells the room. Both sides import this file, so they cannot disagree.

/** Where in the workshop something happens. */
export type Kind = 'write' | 'read' | 'test' | 'run' | 'think' | 'rest';

export type Verb =
  | 'edit'
  | 'read'
  | 'search'
  | 'web'
  | 'git'
  | 'test'
  | 'types'
  | 'lint'
  | 'look'
  | 'browser'
  | 'build'
  | 'install'
  | 'serve'
  | 'wait'
  | 'commit'
  | 'push'
  | 'run'
  | 'tool'
  | 'think'
  | 'plan'
  | 'delegate'
  | 'ask'
  | 'report';

export type Tool = 'claude' | 'codex' | 'copilot' | 'gemini' | 'opencode' | 'other';

export interface Action {
  kind: Kind;
  verb: Verb;
  /** A file, a test, a page: what the action is about. Short. */
  target?: string;
}

export interface TestResult {
  passed: number;
  failed: number;
}

export interface Step extends Action {
  id: string;
  at: number;
  end?: number;
  /** What was really run, and the last lines it printed. Secrets are masked. */
  command?: string;
  output?: string;
  failed?: boolean;
  tests?: TestResult;
}

export interface Todo {
  text: string;
  state: 'todo' | 'doing' | 'done';
}

export interface FileTouch {
  /** Relative to the project where that is possible. */
  path: string;
  full: string;
  count: number;
  at: number;
}

export type State = 'working' | 'watching' | 'asking' | 'idle' | 'done' | 'stopped';

export interface Permit {
  id: string;
  action: Action;
  command?: string;
  /** False when only the window of the agent itself can answer. */
  canAnswer: boolean;
}

export interface Reach {
  /** `now`: arrives while it works. `resume`: starts it again with the message. */
  message: 'now' | 'resume' | null;
  stop: boolean;
  /** Why something is not possible, as a key of the texts. */
  why?: 'connect' | 'watchOnly' | 'window';
}

/** A sign-in of Claude Code, with a settings folder of its own. */
export interface Account {
  id: string;
  name: string;
  plan?: string;
  isReady: boolean;
}

export interface Agent {
  id: string;
  sessionId: string;
  parentId?: string;
  tool: Tool;
  name: string;
  /** The id of the account it runs under. */
  account?: string;
  /** What the service said when the allowance of the account was used up. */
  limit?: string;
  project: string;
  state: State;
  now: Action & { since: number };
  startedAt: number;
  lastAt: number;
  todos: { done: number; total: number };
  files: number;
  tests?: TestResult & { at: number };
  question?: string;
  permit?: Permit;
  /** Messages that it has not read yet. */
  unread: number;
  /** When it last read one. */
  readAt?: number;
  /** It was asked to stop, and does so after the step under way. */
  isStopping: boolean;
  reach: Reach;
}

export interface AgentDetail {
  id: string;
  brief?: string;
  said?: string;
  todos: Todo[];
  files: FileTouch[];
  steps: Step[];
}

export interface Alert {
  id: string;
  type: 'question' | 'limit' | 'conflict' | 'loop' | 'silent';
  agentIds: string[];
  path?: string;
  count?: number;
  at: number;
}

export interface Brick {
  path: string;
  full: string;
  agentId: string;
  count: number;
  at: number;
  isShared?: boolean;
}

export interface Project {
  path: string;
  name: string;
  live: number;
}

export interface Room {
  agents: Agent[];
  alerts: Alert[];
  bricks: Brick[];
  projects: Project[];
  accounts: Account[];
  /** Whether running Claude Code sessions can be steered from here. */
  isConnected: boolean;
  /** Which tools can start a new task on this computer. */
  starters: Tool[];
  isDemo: boolean;
  /** Seen from elsewhere, over a relay. Nothing can be steered from there. */
  isWatchOnly?: boolean;
}
