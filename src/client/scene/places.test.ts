import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DESKS, PLACES } from './places.ts';

test('everybody looks at what they work with', () => {
  // Zero is towards the front, where the desks stand before their robots.
  for (const [i, { z, turn }] of PLACES.desk.entries()) {
    assert.ok(DESKS[i]![1] > z && Math.cos(turn) > 0.7);
  }
  // Servers and whiteboard are at the back wall.
  for (const { turn } of [...PLACES.run, ...PLACES.think]) assert.ok(Math.cos(turn) < -0.7);
});
