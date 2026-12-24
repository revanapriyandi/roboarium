import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { SkyKind } from '../../../shared/types.ts';
import { flashAt } from './flash.ts';
import { weatherAt } from './weather.ts';

const MINUTE = 60_000;
const START = Date.UTC(2026, 11, 25);
const month = Array.from({ length: 30 * 24 * 60 }, (_, i) => weatherAt(START + i * MINUTE));
const day = Array.from({ length: 24 * 60 * 20 }, (_, i) => weatherAt(START + (i * MINUTE) / 20));

test('everybody has the same weather at the same time', () => {
  assert.deepEqual(weatherAt(START + 5), weatherAt(START + 5));
});

test('a forecast counts more than the clock, and changes slowly from hour to hour', () => {
  const hour = (at: number, kind: SkyKind, clouds: number, rain: number) => {
    return { at, kind, clouds, rain, degrees: 27 };
  };
  const hours = [hour(START, 'partly', 0.3, 0), hour(START + 180 * MINUTE, 'drizzle', 1, 0.4)];
  const forecast = { source: 'BMKG', place: 'Jakarta', hours };
  const first = weatherAt(START, forecast);
  assert.deepEqual([first.clouds, first.rain, first.cumulus, first.sheet], [0.3, 0, 1, 0]);
  assert.ok(Math.abs(weatherAt(START + 90 * MINUTE, forecast).rain - 0.2) < 1e-9);
  // BMKG often starts with the next hour. That one is closer to the truth than the clock.
  assert.deepEqual(weatherAt(START - 100 * MINUTE, forecast), first);
  const last = weatherAt(START + 180 * MINUTE - 1, forecast);
  assert.ok(last.sheet > 0.8 && last.cumulus < 0.01);
  // An old one is of no use.
  const late = START + 600 * MINUTE;
  assert.deepEqual(weatherAt(late, forecast), weatherAt(late));
});

test('it rains now and then, and only from a covered sky', () => {
  const wet = month.filter(({ rain }) => rain > 0.05).length / month.length;
  assert.ok(wet > 0.1 && wet < 0.35, `${wet}`);
  assert.ok(month.some(({ clouds }) => clouds === 0));
  for (const { clouds, rain } of month) if (rain > 0) assert.ok(clouds > 0.7);
});

test('the weather never changes from one moment to the next', () => {
  day.slice(1).forEach(({ rain, clouds }, i) => {
    assert.ok(Math.abs(rain - day[i]!.rain) < 0.03 && Math.abs(clouds - day[i]!.clouds) < 0.03);
  });
});

test('what the service says counts more than how much it measured', () => {
  const at = (kind: SkyKind, clouds: number): number => {
    const hour = { kind, clouds, rain: 0, degrees: 27 };
    const hours = [
      { ...hour, at: START },
      { ...hour, at: START + MINUTE },
    ];
    return weatherAt(START, { source: 'BMKG', place: 'Jakarta', hours }).clouds;
  };
  // Its fair days in Jakarta often have a cover of 90 percent, by clouds that let the sun through.
  assert.equal(at('partly', 0.9), 0.45);
  assert.equal(at('clear', 0), 0);
  assert.equal(at('storm', 0.4), 0.9);
});

test('lightning is rare, and never flickers', () => {
  const light = Array.from({ length: 60 * 100 }, (_, i) => flashAt(1e9 + i / 100));
  const starts = light.filter((value, i) => value > 0 && light[i - 1] === 0).length;
  assert.ok(starts >= 2 && starts <= 9, `${starts}`);
  assert.ok(light.every((value) => value >= 0 && value <= 1));
});
