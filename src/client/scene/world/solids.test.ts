import assert from 'node:assert/strict';
import { test } from 'node:test';

import { heightOf } from '../house.ts';
import { PLACES } from '../places.ts';
import { LOTS } from './lots.ts';
import { heightAt, type Place, pushOut, solidsOf, supportAt } from './solids.ts';

const BODY = 0.35;
const lobby: Place = {
  level: 0,
  hasWing: true,
  isGateOpen: true,
  neighbours: 1,
  highest: 3,
  pile: 0,
};
const floor: Place = { ...lobby, level: 2 };

type Spot = [x: number, z: number];

function walk(place: Place, from: Spot, to: Spot): { x: number; z: number } {
  const solids = solidsOf(place);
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
  assert.ok(walk(floor, [3.5, -5], [3.5, -12]).z > -7);
  assert.ok(walk(floor, [-8, 3], [-14, 3]).x > -10);
  const { x, z } = walk({ ...floor, pile: 3 }, [0.1, 5], [0.1, 0]);
  assert.ok(Math.hypot(x, z) > 2);
});

test('nobody falls out of an upper floor', () => {
  for (const place of [floor, { ...floor, hasWing: false }]) {
    assert.ok(walk(place, [1.7, 4], [1.7, 14]).z < 7.3);
    assert.ok(walk(place, [9.7, 0.2], [30, 0.2]).x < 16.3);
  }
});

test('the door lets people in only while it is open', () => {
  const { x, z } = walk(lobby, [1.7, 14], [1.7, 4]);
  assert.ok(Math.hypot(x - 1.7, z - 4) < 0.01);
  assert.ok(walk({ ...lobby, isGateOpen: false }, [1.7, 14], [1.7, 4]).z > 7.3);
  const [homeX, homeZ] = LOTS[1]!;
  assert.ok(walk(lobby, [homeX + 1.7, homeZ + 14], [homeX + 1.7, homeZ]).z > homeZ + 7);
});

test('every robot can be reached closely enough to talk, also in its office', () => {
  const solids = solidsOf(floor);
  for (const { x, z } of Object.values(PLACES).flat()) {
    const near = { x, z };
    pushOut(near, solids, BODY);
    assert.ok(Math.hypot(near.x - x, near.z - z) < 1.5, `${x}, ${z}`);
  }
  const { x, z } = walk(floor, [9.8, -0.58], [12.5, -0.58]);
  assert.ok(Math.hypot(x - 12.5, z + 0.58) < 0.1);
});

test('every floor has its height, and the lobby lies a little above the meadow', () => {
  assert.equal(heightAt(0, 5, floor, 0), heightOf(2));
  assert.equal(heightAt(0, 5, lobby, 0), 0);
  assert.ok(heightAt(1.7, 9.6, lobby, 0) < 0);
  assert.ok(heightAt(-40, 30, lobby, 0) < heightAt(1.7, 9.6, lobby, 0));
});

test('the stairs can be reached from every floor, and end at the top and at the bottom', () => {
  const door: Spot = [-11, -4.55];
  for (const place of [lobby, floor]) {
    const { x, z } = walk(place, [-9.5, -4.55], door);
    assert.ok(Math.hypot(x - door[0], z - door[1]) < 0.1);
  }
  // From the landing of the lobby nobody goes further down, and at the top nobody further up.
  assert.ok(walk(lobby, [-12.3, -4.6], [-12.3, 0]).z < -3.7);
  assert.ok(walk({ ...floor, level: 3 }, [-11, -4.6], [-11, 0]).z < -3.7);
  assert.ok(walk(floor, [-11, -4.6], [-11, 1.2]).z > 1);
});

test('low things can be climbed: a stage with a step, and a pouf with a jump', () => {
  const solids = solidsOf(floor);
  assert.equal(supportAt({ x: 1, z: 0 }, solids, 0), 0.28);
  const { x, z } = PLACES.rest[0]!;
  assert.equal(supportAt({ x, z }, solids, 0), 0);
  assert.equal(supportAt({ x, z }, solids, 0.5), 0.45);
  const above = { x, z };
  pushOut(above, solids, BODY, 0.5);
  assert.deepEqual(above, { x, z });
  // Nobody climbs a wall, however high they jump.
  const wall = { x: 3, z: -7 };
  pushOut(wall, solids, BODY, 1);
  assert.ok(wall.z > -6.95);
});
