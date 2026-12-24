import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Agent } from '../../shared/types.ts';
import { feelingOf, withoutDesk } from './feel.ts';

const NOW = 1_000_000_000;
const agent = (more: Partial<Agent>): Agent => ({
  id: 'a',
  sessionId: 'a',
  tool: 'claude',
  name: 'a',
  project: '/p',
  state: 'working',
  now: { kind: 'write', verb: 'edit', since: NOW },
  startedAt: NOW,
  lastAt: NOW,
  files: 0,
  todos: { done: 0, total: 0 },
  unread: 0,
  isStopping: false,
  reach: { message: null, stop: false },
  ...more,
});

test('everybody works at a desk, and without one where the work is', () => {
  assert.equal(feelingOf(agent({}), [], NOW).place, 'desk');
  const testing = agent({ now: { kind: 'test', verb: 'test', since: NOW } });
  const feeling = feelingOf(testing, [], NOW);
  assert.deepEqual([feeling.place, feeling.kind], ['desk', 'test']);
  assert.deepEqual([withoutDesk(feeling).place, withoutDesk(feeling).mood], ['run', 'checking']);
  const waiting = feelingOf(agent({ state: 'asking' }), [], NOW);
  assert.equal(withoutDesk(waiting).place, 'front');
});

test('whoever needs you comes to the front, whatever else is wrong', () => {
  const loop = { id: 'l', type: 'loop' as const, agentIds: ['a'], at: NOW };
  assert.equal(feelingOf(agent({ state: 'asking' }), [loop], NOW).place, 'front');
  assert.equal(feelingOf(agent({}), [loop], NOW).emotion, 'annoyed');
});

test('results show in the face for a moment', () => {
  const passed = agent({ tests: { passed: 3, failed: 0, at: NOW - 1000 } });
  const failed = agent({ tests: { passed: 3, failed: 1, at: NOW - 1000 } });
  assert.equal(feelingOf(passed, [], NOW).emotion, 'happy');
  assert.equal(feelingOf(failed, [], NOW).emotion, 'worried');
  assert.equal(feelingOf(failed, [], NOW + 60_000).emotion, 'focused');
});

test('rest has a history: glad, content, asleep, or out of allowance', () => {
  const done = agent({ state: 'done' });
  assert.equal(feelingOf(done, [], NOW + 1000).emotion, 'happy');
  assert.equal(feelingOf(done, [], NOW + 60_000).emotion, 'confident');
  assert.equal(feelingOf(done, [], NOW + 3_600_000).mood, 'sleeping');
  assert.equal(feelingOf(agent({ state: 'stopped', limit: 'x' }), [], NOW).icon, 'limit');
});
