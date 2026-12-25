import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matrixOnto } from './quad.ts';

/** Where a point of the sheet comes to lie. */
function through(matrix: string, x: number, y: number): [number, number] {
  const m = matrix.slice(9, -1).split(',').map(Number);
  const w = m[3]! * x + m[7]! * y + m[15]!;
  return [(m[0]! * x + m[4]! * y + m[12]!) / w, (m[1]! * x + m[5]! * y + m[13]!) / w];
}

test('every corner of the sheet lies on its corner', () => {
  const corners: [number, number][] = [
    [120, 80],
    [420, 130],
    [400, 330],
    [90, 390],
  ];
  const matrix = matrixOnto(corners, 800, 500);
  const sheet = [
    [0, 0],
    [800, 0],
    [800, 500],
    [0, 500],
  ] as const;
  sheet.forEach(([x, y], i) => {
    const [right, down] = through(matrix, x, y);
    assert.ok(Math.hypot(right - corners[i]![0], down - corners[i]![1]) < 0.5);
  });
});
