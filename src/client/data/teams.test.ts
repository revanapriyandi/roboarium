import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Agent, State } from '../../shared/types.ts';
import { teamsOf } from './teams.ts';

const agent = (id: string, state: State, parentId?: string): Agent =>
  ({ id, state, parentId, startedAt: id.charCodeAt(0) }) as Agent;
const idsOf = (agents: Agent[]): string[][] =>
  teamsOf(agents).map(({ lead, helpers }) => [lead.id, ...helpers.map(({ id }) => id)]);

test('helpers stand with whoever leads them, and nobody is missing', () => {
  const crew = [
    agent('a', 'working'),
    agent('b', 'done', 'a'),
    agent('c', 'working', 'a'),
    agent('d', 'working', 'c'),
    agent('e', 'working', 'gone'),
  ];
  assert.deepEqual(idsOf(crew), [['a', 'c', 'd', 'b'], ['e']]);
});

test('a team comes first when anybody in it needs an answer', () => {
  const crew = [agent('a', 'working'), agent('b', 'idle'), agent('c', 'asking', 'b')];
  assert.deepEqual(idsOf(crew), [['b', 'c'], ['a']]);
});

test('a circle of parents ends', () => {
  const crew = [agent('a', 'working', 'b'), agent('b', 'working', 'a')];
  assert.equal(idsOf(crew).flat().length, 2);
});
