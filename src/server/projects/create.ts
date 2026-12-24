// Makes the folder of a new project, and puts its team into it.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import { folderName, KINDS, MOST, type NewProject, type Role, ROLES } from '../../shared/team.ts';
import { BadRequest } from '../bad-request.ts';
import { tidy } from '../log/paths.ts';
import { agentFile, BRIEFS } from './roles.ts';

const LONGEST = 8000;
const USUAL = ['Projects', 'projects', 'Code', 'code', 'dev', 'src'];

const isFolder = (path: string): boolean => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

/** Where new projects can go: beside those that are there, or in the usual folder for them. */
export function placesOf(projects: string[], home = homedir()): string[] {
  const usual = USUAL.map((name) => join(home, name)).find(isFolder) ?? home;
  const beside = projects.map((path) => dirname(path)).filter(isFolder);
  const seen = new Set<string>();
  return [...beside, usual]
    .map((path) => tidy(path))
    .filter((path) => {
      const key = process.platform === 'win32' ? path.toLowerCase() : path;
      return !seen.has(key) && seen.add(key);
    });
}

/** Takes nothing for granted that comes from the page. */
export function toNewProject(body: Record<string, unknown>, places: string[]): NewProject {
  const name = folderName(typeof body.name === 'string' ? body.name : '');
  if (!name) throw new BadRequest('This name cannot be a folder');
  const place = places.find((one) => one === body.place);
  if (!place) throw new BadRequest('Unknown folder');
  const goal = typeof body.goal === 'string' ? body.goal.trim() : '';
  if (!goal || goal.length > LONGEST) throw new BadRequest('Say what it should become');
  const team = [...new Set(Array.isArray(body.team) ? body.team : [])].filter((one): one is Role =>
    ROLES.includes(one as Role),
  );
  if (team.length > MOST) throw new BadRequest(`At most ${MOST} agents`);
  const kind = KINDS.find((one) => one === body.kind) ?? 'other';
  return { name, place, kind, goal, team };
}

/** Never touches a folder that is there already. Gives its path. */
export function createProject({ name, place, team }: NewProject): string {
  const folder = join(place, name);
  if (existsSync(folder)) throw new BadRequest('There is a folder with this name already');
  mkdirSync(folder);
  // A project without a history cannot be undone. Without git it still works.
  spawnSync('git', ['init', '--quiet'], { cwd: folder, windowsHide: true, timeout: 20_000 });
  if (team.length) {
    const agents = join(folder, '.claude', 'agents');
    mkdirSync(agents, { recursive: true });
    for (const role of team) writeFileSync(join(agents, `${role}.md`), agentFile(role));
  }
  return tidy(folder);
}

/** What the lead is told. Its first line is the name of the agent in the room. */
export function firstTask({ name, kind, goal, team }: NewProject, knowsAgents: boolean): string {
  const crew = team.map((role) => `- ${role}: ${BRIEFS[role].when}`).join('\n');
  const lead = knowsAgents
    ? 'You lead this team. Give each of them the part that fits, with the agent of that name:'
    : 'Take these roles one after the other, and do what each of them would do:';
  return [
    `Build ${name}`,
    '',
    `This is a new and empty project (${kind}). What it should become:`,
    goal,
    ...(crew ? ['', lead, crew] : []),
    '',
    'Begin with a short plan. Build the smallest version that works first, check it, and then go on.',
    'Stay inside this folder. Do not publish, deploy or push anything.',
  ].join('\n');
}
