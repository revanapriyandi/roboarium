import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isFree, isOnLot, LAKE, LOTS, STREETS } from './lots.ts';

test('no street runs through a workshop, and no tree stands on either', () => {
  for (const [x, z] of LOTS) {
    assert.ok(isOnLot([x, z]));
    assert.ok(!isFree([x, z]));
    // The hall is 20.6 by 14.6 metres, and streets are 5 wide.
    assert.ok(STREETS.across.every((at) => Math.abs(at - z) > 7.3 + 2.5));
    assert.ok(STREETS.along.every((at) => Math.abs(at - x) > 10.3 + 2.5));
  }
  assert.ok(!isFree([0, STREETS.across[1]!]));
  assert.ok(isFree([-70, -45 + 18]));
});

test('no street runs through the lake', () => {
  const reach = LAKE.radius + 1.6 + 2.5;
  assert.ok(STREETS.across.every((at) => Math.abs(at - LAKE.z) > reach));
  assert.ok(STREETS.along.every((at) => Math.abs(at - LAKE.x) > reach));
});
