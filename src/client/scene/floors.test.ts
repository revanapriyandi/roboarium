import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Agent } from '../../shared/types.ts';
import { chiefsOf, createPlanner, OFFICES, SEATS } from './floors.ts';
import { heightOf, levelAt, FOCUS } from './house.ts';

const agent = (id: string, project: string, more: Partial<Agent> = {}): Agent =>
  ({ id, project, ...more }) as Agent;
const crew = (count: number, project: string, from = 0): Agent[] =>
  Array.from({ length: count }, (_, i) => agent(`${project}${i + from}`, project));
const projects = ['a', 'b'].map((path) => ({ path, name: path.toUpperCase(), live: 0 }));

test('every project has a floor, and a second one when the desks are taken', () => {
  const plan = createPlanner();
  const { floors, hasWing } = plan({
    agents: [...crew(SEATS + 1, 'a'), ...crew(2, 'b')],
    projects,
  });
  assert.deepEqual(
    floors.map(({ name, part, agentIds }) => [name, part, agentIds.length]),
    [
      ['A', 1, SEATS],
      ['A', 2, 1],
      ['B', 1, 2],
    ],
  );
  assert.equal(hasWing, false);
});

test('nobody moves when others come and go, and empty floors disappear', () => {
  const plan = createPlanner();
  const [first, second] = [crew(3, 'a'), crew(2, 'b')];
  const before = plan({ agents: [...first, ...second], projects });
  const later = plan({ agents: [...second, ...first, ...crew(SEATS, 'a', 3)], projects });
  assert.deepEqual(
    later.floors.map(({ path, part }) => path + part),
    ['a1', 'a2', 'b1'],
  );
  assert.equal(later.floors[2]!.key, before.floors[1]!.key);
  assert.deepEqual(later.floors[0]!.agentIds.slice(0, 3), before.floors[0]!.agentIds);
  const { floors } = plan({ agents: second, projects });
  assert.deepEqual(
    floors.map(({ key }) => key),
    [before.floors[1]!.key],
  );
});

test('whoever leads or has a role gets an office, and takes no desk', () => {
  const boss = agent('boss', 'a');
  const expert = agent('expert', 'a', { role: 'security-tester' });
  const helpers = crew(SEATS, 'a').map((one) => ({ ...one, parentId: 'boss' }));
  const agents = [boss, expert, ...helpers];
  assert.deepEqual([...chiefsOf(agents)], ['boss', 'expert']);
  const { floors, hasWing } = createPlanner()({ agents, projects });
  assert.equal(floors.length, 1);
  assert.equal(hasWing, true);
  const crowd = crew(SEATS + OFFICES + 1, 'a').map((one) => ({ ...one, role: 'x' }));
  assert.equal(createPlanner()({ agents: crowd, projects }).floors.length, 2);
});

test('the height of the camera tells the floor', () => {
  for (const level of [0, 1, 5]) assert.equal(levelAt(heightOf(level) + FOCUS, 5), level);
  assert.equal(levelAt(500, 5), 5);
  assert.equal(levelAt(-5, 5), 0);
});
