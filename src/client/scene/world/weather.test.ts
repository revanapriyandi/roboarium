import assert from 'node:assert/strict';
import { test } from 'node:test';

import { weatherAt } from './weather.ts';

const MINUTE = 60_000;
const START = Date.UTC(2026, 11, 25);
const month = Array.from({ length: 30 * 24 * 60 }, (_, i) => weatherAt(START + i * MINUTE));
const day = Array.from({ length: 24 * 60 * 20 }, (_, i) => weatherAt(START + (i * MINUTE) / 20));

test('everybody has the same weather at the same time', () => {
  assert.deepEqual(weatherAt(START + 5), weatherAt(START + 5));
});

test('a forecast counts more than the clock, and changes slowly from hour to hour', () => {
  const hour = (at: number, clouds: number, rain: number) => ({ at, clouds, rain, degrees: 27 });
  const hours = [hour(START, 0.2, 0), hour(START + 180 * MINUTE, 1, 0.4)];
  const forecast = { source: 'BMKG', place: 'Jakarta', hours };
  assert.deepEqual(weatherAt(START, forecast), { clouds: 0.2, rain: 0 });
  assert.ok(Math.abs(weatherAt(START + 90 * MINUTE, forecast).rain - 0.2) < 1e-9);
  // BMKG often starts with the next hour. That one is closer to the truth than the clock.
  assert.deepEqual(weatherAt(START - 100 * MINUTE, forecast), { clouds: 0.2, rain: 0 });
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
