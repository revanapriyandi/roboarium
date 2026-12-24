import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Vector3 } from 'three';

import { LIMITS, toComfort, USUAL } from './comfort.ts';
import { reachIn } from './eyes.ts';
import { STOREY } from './house.ts';
import { FLIGHT, stairHeight, STAIRS } from './stairwell.ts';

test('settings from storage are only taken when they make sense', () => {
  assert.deepEqual(toComfort(null), USUAL);
  assert.deepEqual(toComfort({ speed: 'fast', mouse: NaN, hasBob: 1 }), USUAL);
  const { speed, lens, isInverted } = toComfort({ speed: 99, lens: 1, isInverted: true });
  assert.deepEqual([speed, lens, isInverted], [LIMITS.speed.max, LIMITS.lens.min, true]);
});

test('the camera stops at a wall', () => {
  const walls = { min: new Vector3(-1, 0, -1), max: new Vector3(1, 3, 1) };
  assert.equal(reachIn(walls, new Vector3(0, 1, 0), new Vector3(0, 0, 4)), 0.25);
  assert.equal(reachIn(walls, new Vector3(0, 1, 0), new Vector3(0.5, 0, 0)), 1);
  assert.equal(reachIn(walls, new Vector3(2, 1, 0), new Vector3(1, 0, 0)), 0);
});

test('the stairs lead without a jump from one floor to the next, and back', () => {
  const [inner, outer] = [STAIRS.right - 0.6, STAIRS.left + 0.6];
  const way: [number, number][] = [];
  for (let z = FLIGHT.from - 1; z <= FLIGHT.to + 0.8; z += 0.05) way.push([inner, z]);
  for (let x = inner; x >= outer; x -= 0.05) way.push([x, FLIGHT.to + 0.8]);
  for (let z = FLIGHT.to + 0.8; z >= FLIGHT.from - 1; z -= 0.05) way.push([outer, z]);
  const climb = (steps: [number, number][], start: number): number =>
    steps.reduce((y, [x, z]) => {
      const next = stairHeight(x, z, y);
      assert.ok(Math.abs(next - y) < 0.1, `${x}, ${z}: ${y} to ${next}`);
      return next;
    }, start);
  assert.ok(Math.abs(climb(way, STOREY) - 2 * STOREY) < 1e-9);
  assert.ok(Math.abs(climb([...way].reverse(), 2 * STOREY) - STOREY) < 1e-9);
});
