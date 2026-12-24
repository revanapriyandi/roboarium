import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BUILDINGS } from './blocks.ts';
import { HALL, LAKE, LAMPS, LOTS, STREET, STREETS } from './lots.ts';
import { TREES } from './woods.ts';

test('no office stands on a street, in the lake or on a workshop', () => {
  assert.ok(BUILDINGS.length > 150);
  for (const { x, z, wide, deep } of BUILDINGS) {
    const curb = STREET.wide / 2;
    assert.ok(STREETS.across.every((at) => Math.abs(at - z) > deep / 2 + curb));
    assert.ok(STREETS.along.every((at) => Math.abs(at - x) > wide / 2 + curb));
    assert.ok(Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.radius);
    for (const [lotX, lotZ] of LOTS) {
      const isApart =
        Math.abs(lotX - x) > wide / 2 + HALL.halfWide ||
        Math.abs(lotZ - z) > deep / 2 + HALL.halfDeep;
      assert.ok(isApart);
    }
  }
});

test('trees and lamps stand beside the streets and outside the offices', () => {
  for (const [x, z] of [...TREES, ...LAMPS]) {
    assert.ok(STREETS.across.every((at) => Math.abs(at - z) > STREET.wide / 2));
    assert.ok(STREETS.along.every((at) => Math.abs(at - x) > STREET.wide / 2));
    const isInside = BUILDINGS.some(
      (one) => Math.abs(one.x - x) < one.wide / 2 && Math.abs(one.z - z) < one.deep / 2,
    );
    assert.ok(!isInside, `${x}, ${z}`);
  }
});
