import assert from 'node:assert/strict';
import { test } from 'node:test';

import { besideOf, mannerOf } from './manner.ts';
import { DESKS, PLACES } from './places.ts';

test('sitting is for the laptop, a desk for its computer, and everything else for the phone', () => {
  assert.equal(mannerOf({ isSitting: true, away: 1, hasDesk: true }, null), 'laptop');
  assert.equal(mannerOf({ isSitting: false, away: 2, hasDesk: true }, null), 'computer');
  assert.equal(mannerOf({ isSitting: false, away: 2, hasDesk: false }, null), 'lean');
  assert.equal(mannerOf({ isSitting: false, away: Infinity, hasDesk: true }, 'computer'), 'phone');
});

test('at the border it stays as it is', () => {
  const between = { isSitting: false, away: 3, hasDesk: false };
  assert.equal(mannerOf(between, 'lean'), 'lean');
  assert.equal(mannerOf(between, 'phone'), 'phone');
});

test('one looks at the screen from the side on which one came', () => {
  const [robot, [x, z]] = [PLACES.desk[0]!, DESKS[0]!];
  const left = besideOf(robot, { x: robot.x - 2, z: robot.z });
  const right = besideOf(robot, { x: robot.x + 2, z: robot.z });
  assert.ok(left.way.length === 1 && left.way[0]!.x < robot.x);
  assert.ok(right.way.length === 1 && right.way[0]!.x > robot.x);
  assert.deepEqual(left.screen, { x, z });
  // Without a desk nobody has to go anywhere.
  assert.deepEqual(besideOf(PLACES.front[0]!, { x: 0, z: 0 }).way, []);
});

test('from the front the way leads round the desk, and ends behind it', () => {
  for (const robot of PLACES.desk) {
    const { way } = besideOf(robot, { x: robot.x, z: robot.z + 2.2 });
    assert.ok(way.length > 1);
    assert.ok(Math.abs(way.at(-1)!.x - robot.x) < 1 && way.at(-1)!.z < robot.z + 0.2);
  }
});
