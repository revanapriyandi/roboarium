import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pull, springAt } from './spring.ts';

test('a spring starts without a jolt, never swings past, and ends the same at every pace', () => {
  const [fast, slow] = [springAt(0), springAt(0)];
  const steps: number[] = [];
  for (let i = 0; i < 120; i++) {
    const from = fast.at;
    pull(fast, 1, 10, 1 / 120);
    steps.push(fast.at - from);
    if (i % 4 === 3) pull(slow, 1, 10, 1 / 30);
    assert.ok(fast.at <= 1);
  }
  assert.ok(steps[0]! < Math.max(...steps) / 5);
  assert.ok(Math.abs(fast.at - slow.at) < 1e-9 && fast.at > 0.99);
});
