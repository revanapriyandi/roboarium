// A room with made-up agents, for looking around, for screenshots, and for working on Roboarium.
import { randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { Tool } from '../../shared/types.ts';
import { Desk } from '../control/desk.ts';
import { answerHook } from '../control/hooks.ts';
import { Runner, type Task } from '../control/runner.ts';
import type { Pass } from '../share/pass.ts';
import { createClaude } from '../sources/claude.ts';
import type { Source } from '../sources/source.ts';
import { Player } from './player.ts';
import { FORECAST, HELPERS, type Part, PERMIT, QUESTION } from './script.ts';

/** Nobody has this card, and nobody lives next door. */
export const DEMO_PASS: Pass = { building: 'RB-DEMO-0001', guests: [], neighbours: 3 };

class DemoRunner extends Runner {
  private readonly begin: (task: Task) => string;

  constructor(begin: (task: Task) => string) {
    super('');
    this.begin = begin;
  }

  override get starters(): Tool[] {
    return ['claude', 'codex'];
  }

  override isRunning(): boolean {
    return true;
  }

  override start(task: Task): string {
    return this.begin(task);
  }

  override stop(): boolean {
    return false;
  }
}

class DemoDesk extends Desk {
  override isConnected = true;

  override connect(shouldConnect: boolean): void {
    this.isConnected = shouldConnect;
  }
}

/** Only files that exist count as changed, so the made-up ones are there from the start. */
function prepare(folder: string, parts: Part[]): void {
  mkdirSync(folder, { recursive: true });
  for (const { input } of parts.flatMap(({ moves }) => moves)) {
    if (typeof input.file_path !== 'string') continue;
    const file = join(folder, input.file_path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, '');
  }
}

const recruited = (folder: string): string[] => {
  try {
    return readdirSync(join(folder, '.claude', 'agents')).map((file) => file.replace('.md', ''));
  } catch {
    return [];
  }
};

export function startDemo(): { desk: Desk; sources: Source[] } {
  const home = mkdtempSync(join(tmpdir(), 'roboarium-demo-'));
  process.on('exit', () => rmSync(home, { recursive: true, force: true }));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => process.exit());
  const shop = join(home, 'flower-shop');
  const tools = new Map<string, Tool>();
  let sessions = 0;

  const weather = join(home, 'weather-app');
  const bikes = join(home, 'bike-rental');
  prepare(shop, HELPERS);
  prepare(weather, [FORECAST]);
  prepare(bikes, []);

  const open = (name: string, cwd: string, id: string = randomUUID()): Player => {
    mkdirSync(join(home, 'sessions'), { recursive: true });
    const entry = { pid: process.pid, sessionId: id, cwd, name, status: 'busy' };
    writeFileSync(join(home, 'sessions', `${++sessions}.json`), JSON.stringify(entry));
    return new Player(join(home, 'projects', 'demo', `${id}.jsonl`), cwd, id);
  };

  /** A helper with a role of its own, as Claude Code would start it. */
  const joinTeam = (cwd: string, lead: string, role: string, i: number): void => {
    const part: Part = {
      ...HELPERS[i % HELPERS.length]!,
      id: `${lead.slice(0, 6)}${i}`,
      name: role,
    };
    prepare(cwd, [part]);
    const file = join(home, 'projects', 'demo', lead, 'subagents', `agent-${part.id}.jsonl`);
    const player = new Player(file, cwd, lead, part.id);
    const about = { description: role, agentType: role, isBuiltIn: false };
    writeFileSync(file.replace('.jsonl', '.meta.json'), JSON.stringify(about));
    void player.play(desk, part);
  };

  const extra = (task: Task): string => {
    const id = task.resume && !task.resume.isCopy ? task.resume.id : randomUUID();
    tools.set(id, task.tool);
    const part: Part = { ...HELPERS[1]!, id, name: task.text, brief: task.text };
    prepare(task.cwd, [part]);
    const title = task.text.split('\n')[0]!.slice(0, 40);
    void open(title, task.cwd, id).play(desk, part, 1);
    for (const [i, role] of recruited(task.cwd).entries()) {
      setTimeout(() => joinTeam(task.cwd, id, role, i), 1200 * (i + 1));
    }
    return id;
  };
  const desk: Desk = new DemoDesk(new DemoRunner(extra));

  const lead = randomUUID();
  const boss = open('New checkout', shop, lead);
  boss.ask('Build the new checkout. Split the work between helpers.');
  boss.begin('Workflow', { description: 'four helpers' });
  const helpers = join(home, 'projects', 'demo', lead, 'subagents');
  for (const [i, part] of HELPERS.entries()) {
    const file = join(helpers, `agent-${part.id}.jsonl`);
    const player = new Player(file, shop, lead, part.id);
    writeFileSync(
      file.replace('.jsonl', '.meta.json'),
      JSON.stringify({
        description: part.name,
        agentType: part.role ?? 'general-purpose',
        isBuiltIn: !part.role,
      }),
    );
    setTimeout(() => void player.play(desk, part), i * 1500);
  }

  const asking = open('Guest carts', shop);
  asking.ask('Let guests keep their cart.');
  asking.begin('AskUserQuestion', { questions: [QUESTION] });

  const careful = randomUUID();
  const release = open('Release', bikes, careful);
  tools.set(careful, 'codex');
  release.ask('Publish the branch when everything is ready.');
  const push = release.begin(PERMIT.tool, PERMIT.input);
  const event = { session_id: careful, tool_name: PERMIT.tool, tool_input: PERMIT.input };
  void answerHook(desk, { ...event, hook_event_name: 'PermissionRequest' }, Date.now()).then(
    ({ hookSpecificOutput: answer }) => {
      const isAllowed = answer?.decision?.behavior === 'allow';
      release.finish(push, isAllowed ? 'Published new-checkout' : 'Refused', !isAllowed);
      release.say(isAllowed ? 'The branch is online.' : 'I left the branch where it is.', true);
    },
  );

  void open(FORECAST.name, weather).play(desk, FORECAST);

  const source = createClaude(home);
  const poll: Source['poll'] = (now) =>
    source.poll(now).map((one) => ({ ...one, tool: tools.get(one.sessionId) ?? one.tool }));
  return { desk, sources: [{ tool: 'claude', poll }] };
}
