import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createForecast, toForecast } from './bmkg.ts';

const point = (hour: number, about: object = {}) => ({
  datetime: new Date(Date.UTC(2026, 11, 25, hour)).toISOString(),
  t: 27,
  tcc: 80,
  weather: 3,
  ...about,
});
const answer = (...points: object[]) => ({
  data: [{ cuaca: [points.slice(0, 2), points.slice(2)] }],
});

test('reads clouds, rain and warmth, in the order of time', () => {
  const forecast = toForecast(
    answer(point(6, { weather: 95 }), point(0), point(3, { weather: 61 })),
  );
  assert.deepEqual(
    forecast?.hours.map(({ kind, clouds, rain, degrees }) => [kind, clouds, rain, degrees]),
    [
      ['cloudy', 0.8, 0, 27],
      ['drizzle', 0.8, 0.4, 27],
      ['storm', 0.8, 1, 27],
    ],
  );
});

test('an answer that makes no sense is no weather', () => {
  for (const body of [null, 'x', {}, { data: [] }, answer(), answer(point(0, { tcc: null }))]) {
    assert.equal(toForecast(body), null);
  }
});

test('asks once, keeps what it knows, and gives a point on both sides of now', async () => {
  let asked = 0;
  const ask = (() => {
    asked += 1;
    return Promise.resolve(Response.json(answer(point(0), point(3), point(6), point(9))));
  }) as unknown as typeof fetch;
  const forecast = createForecast(ask);
  const now = Date.UTC(2026, 11, 25, 4);
  assert.equal(forecast(now), undefined);
  await new Promise((resolve) => setTimeout(resolve, 20));
  const { hours } = forecast(now + 1)!;
  assert.ok(hours[0]!.at <= now && hours[1]!.at > now);
  assert.equal(asked, 1);
});

test('without a network there is no weather, and no error', async () => {
  const forecast = createForecast(() => Promise.reject(new Error('offline')));
  forecast(1e12);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(forecast(1e12 + 1), undefined);
});
