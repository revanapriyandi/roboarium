import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hourFor, isNight, lightAt } from './hours.ts';

test('the world has the time of the visitor, unless they chose day or night', () => {
  const evening = new Date(2026, 11, 24, 21, 30);
  assert.equal(hourFor(true, evening), 21.5);
  assert.ok(!isNight(hourFor(false, evening)));
  assert.ok(isNight(hourFor(true, new Date(2026, 11, 24, 12))));
});

test('the sky glows at sunrise and sunset, and the sun crosses the land', () => {
  assert.ok(lightAt(6).glow === 1 && lightAt(17.9).glow > 0.9 && lightAt(18).glow === 1);
  assert.ok(lightAt(12).glow === 0 && lightAt(0).glow === 0);
  assert.ok(lightAt(7).from[0] > 0 && lightAt(17).from[0] < 0);
  for (let hour = 0; hour < 24; hour += 0.25) assert.ok(lightAt(hour).from[1] >= 15);
});
