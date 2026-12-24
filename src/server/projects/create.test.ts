import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { ADVICE, folderName, KINDS, MOST, type Role } from '../../shared/team.ts';
import { tidy } from '../log/paths.ts';
import { createProject, firstTask, placesOf, toNewProject } from './create.ts';

const home = mkdtempSync(join(tmpdir(), 'projects-'));
after(() => rmSync(home, { recursive: true, force: true }));
const place = tidy(home);
const body = { name: 'Flower shop', place, kind: 'web', goal: 'Sell flowers', team: ['frontend'] };

test('a name is one folder, and never a way out of it', () => {
  assert.equal(folderName(' Flower shop '), 'Flower-shop');
  for (const name of ['', '..', '../x', 'a/b', 'a\\b', 'C:', '.git', 'nul', 'con.txt', 'x.']) {
    assert.equal(folderName(name), null, name);
  }
});

test('only known folders and known roles are taken from the page', () => {
  const project = toNewProject({ ...body, team: ['frontend', 'boss', 'frontend', 7] }, [place]);
  assert.deepEqual(project.team, ['frontend']);
  assert.throws(() => toNewProject({ ...body, place: '/etc' }, [place]));
  assert.throws(() => toNewProject({ ...body, goal: ' ' }, [place]));
  assert.throws(() => toNewProject({ ...body, name: '../up' }, [place]));
});

test('the team is written into the new folder, and an old one stays as it is', () => {
  const project = toNewProject({ ...body, team: ['frontend', 'security'] as Role[] }, [place]);
  const folder = createProject(project);
  const file = readFileSync(join(folder, '.claude/agents/security.md'), 'utf8');
  assert.match(file, /^---\nname: security\ndescription: .+\ntools: Read, Grep, Glob, Bash\n---\n/);
  assert.ok(existsSync(join(folder, '.claude/agents/frontend.md')));
  assert.throws(() => createProject(project), /already/);
  const task = firstTask(project, true);
  assert.ok(task.startsWith('Build Flower-shop\n') && task.includes('- security:'));
});

test('new projects go beside the old ones, and advice fits the table', () => {
  mkdirSync(join(home, 'Projects'), { recursive: true });
  const places = placesOf([join(home, 'a'), join(home, 'b')], home);
  assert.deepEqual(places, [place, tidy(join(home, 'Projects'))]);
  for (const kind of KINDS) assert.ok(ADVICE[kind].length <= MOST);
});
