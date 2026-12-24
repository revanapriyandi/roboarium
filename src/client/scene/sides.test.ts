import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PerspectiveCamera, Vector3 } from 'three';

import { seenFrom } from './sides.ts';
import { createFlight } from './flight.ts';

test('the axes show where the camera really sees them', () => {
  for (const [theta, phi] of [
    [0, 1.5],
    [1.1, 0.7],
    [-2.6, 1.2],
  ] as const) {
    const camera = new PerspectiveCamera();
    camera.position.setFromSphericalCoords(10, phi, theta);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    for (const axis of [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ] as const) {
      const seen = new Vector3(...axis).transformDirection(camera.matrixWorldInverse);
      seenFrom(theta, phi, axis).forEach((value, i) => {
        assert.ok(Math.abs(value - seen.getComponent(i)) < 1e-6);
      });
    }
  }
});

test('the camera goes around to the other side, and never through what it looks at', () => {
  const [target, offset] = [new Vector3(), new Vector3(0, 0, 20)];
  const flight = createFlight(target, offset, false);
  flight.turn(Math.PI, 1.5);
  for (let i = 0; i < 300; i += 1) {
    flight.tick(1 / 60);
    assert.ok(Math.abs(offset.length() - 20) < 1e-6);
  }
  assert.ok(offset.z < -19.8);
});

test('the wheel goes to what is under the pointer, which stays where it is', () => {
  const [target, offset] = [new Vector3(3, 1, 2), new Vector3(0, 12, 16)];
  const anchor = new Vector3(8, 1, -4);
  const flight = createFlight(target, offset, false);
  const seen = (): Vector3 => anchor.clone().sub(target.clone().add(offset)).normalize();
  const before = seen();
  flight.zoom(offset.length(), (wish) => wish / 2, anchor);
  for (let i = 0; i < 200; i += 1) {
    flight.tick(1 / 60);
    assert.ok(seen().distanceTo(before) < 1e-6);
  }
  assert.ok(Math.abs(offset.length() - 10) < 0.05);
});
