import assert from 'node:assert/strict';
import { test } from 'node:test';

import { seatNear, seatsOf } from './seats.ts';
import { pushOut, solidsOf } from './world/solids.ts';

test('every seat is close enough to where the visitor can stand', () => {
  for (const level of [0, 1]) {
    const solids = solidsOf({
      level,
      hasWing: true,
      highest: 2,
      isGateOpen: true,
      neighbours: 0,
      pile: 0,
    });
    for (const seat of seatsOf(level, true)) {
      const ahead = {
        x: seat.x + Math.sin(seat.turn) * 0.7,
        z: seat.z + Math.cos(seat.turn) * 0.7,
      };
      pushOut(ahead, solids, 0.35);
      assert.ok(seatNear([seat], ahead, []), `${level}: ${seat.x}, ${seat.z}`);
    }
  }
});

test('nobody sits down on a robot', () => {
  const [seat] = seatsOf(1, false);
  assert.equal(seatNear([seat!], seat!, [[seat!.x, seat!.z, 0.45]]), null);
  assert.equal(seatNear([seat!], seat!, []), seat);
});
