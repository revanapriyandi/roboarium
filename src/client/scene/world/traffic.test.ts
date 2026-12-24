import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createTraffic, LONG, placeOf, type Car, type Place } from './traffic.ts';

const STEP = 1 / 20;

function isTouching(a: Car, b: Car): boolean {
  const half = (car: Car): [number, number] => {
    const long = (car.isVan ? LONG.van : LONG.car) / 2;
    return car.lane.isAcross ? [long, 0.9] : [0.9, long];
  };
  const [one, other, [ax, az], [bx, bz]] = [placeOf(a), placeOf(b), half(a), half(b)];
  return Math.abs(one.x - other.x) < ax + bx && Math.abs(one.z - other.z) < az + bz;
}

test('cars never touch, and traffic never stands still for good', () => {
  const { cars, tick } = createTraffic();
  const gone = cars.map(() => 0);
  for (let i = 0; i < 600 / STEP; i++) {
    tick(STEP, null);
    cars.forEach((car, k) => (gone[k]! += car.speed * STEP));
    for (const [k, car] of cars.entries()) {
      for (const other of cars.slice(k + 1)) {
        assert.ok(!isTouching(car, other), `after ${(i * STEP).toFixed(1)} s`);
      }
    }
  }
  assert.ok(Math.min(...gone) > 1500, `slowest: ${Math.min(...gone)} m in ten minutes`);
});

test('a car stops for somebody on the street, and goes on afterwards', () => {
  const { cars, tick } = createTraffic();
  const car = cars[0]!;
  const { x, z } = placeOf(car);
  const walker: Place = { x: x + 30 * car.lane.way, z };
  for (let i = 0; i < 40 / STEP; i++) tick(STEP, walker);
  assert.ok(car.speed < 0.05);
  assert.ok(Math.abs(placeOf(car).x - walker.x) > 2);
  for (let i = 0; i < 5 / STEP; i++) tick(STEP, null);
  assert.ok(car.speed > 2);
});
