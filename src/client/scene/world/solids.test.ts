import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PLACES } from '../places.ts';
import { LOTS } from './lots.ts';
import { heightAt, pushOut, solidsOf } from './solids.ts';

const BODY = 0.35;
const isFirst = (lot: number): boolean => lot === 0;
const solids = solidsOf(isFirst);

function walk(from: [number, number], to: [number, number]): { x: number; z: number } {
  const at = { x: from[0], z: from[1] };
  const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.3);
  for (let i = 0; i < steps; i++) {
    at.x += (to[0] - from[0]) / steps;
    at.z += (to[1] - from[1]) / steps;
    pushOut(at, solids, BODY);
  }
  return at;
}

test('nobody walks through walls, furniture or the tower', () => {
  assert.ok(walk([3.5, -5], [3.5, -12]).z > -7);
  assert.ok(walk([-8, 3], [-14, 3]).x > -10);
  const { x, z } = walk([0.1, 5], [0.1, 0]);
  assert.ok(Math.hypot(x, z) > 2);
});

test('the way from the street into the workshop is open', () => {
  const { x, z } = walk([1.7, 14], [1.7, 4]);
  assert.ok(Math.hypot(x - 1.7, z - 4) < 0.01);
});

test('every robot can be reached closely enough to talk', () => {
  for (const { x, z } of Object.values(PLACES).flat()) {
    const near = { x, z };
    pushOut(near, solids, BODY);
    assert.ok(Math.hypot(near.x - x, near.z - z) < 1.5, `${x}, ${z}`);
  }
});

test('the floor is higher than the meadow, but only where a workshop stands', () => {
  assert.equal(heightAt(0, 5, isFirst), 0);
  assert.ok(heightAt(1.7, 9, isFirst) < 0);
  assert.ok(heightAt(LOTS[1]![0], LOTS[1]![1], isFirst) < heightAt(1.7, 9, isFirst));
});
