import { ball, group, matte, tube } from '../kit.ts';
import type { Palette } from '../palette.ts';
import { PLACES } from '../places.ts';
import type { Furniture } from './furniture.ts';

/** Soft seats in calm colours, and a little table. */
export function loungeOf({ zones, wood, white, good, isDark }: Palette): Furniture {
  const covers = (
    isDark ? ['#4c5c63', '#7a5344', '#3e5f58'] : ['#8fa3a6', '#c98d72', '#7ba195']
  ).map((colour) => matte(colour, 0.95));
  const base = matte(wood, 0.8);
  const seats = PLACES.rest.flatMap(({ x, z }, i) => {
    const seat = ball(0.52, covers[(i * 2 + Math.floor(i / 5)) % covers.length]!, [x, 0.24, z]);
    seat.scale.y = 0.42;
    return [seat, tube([0.34, 0.3, 0.1], base, [x, 0.05, z], 20)];
  });
  const table = group(
    tube([0.4, 0.4, 0.05], matte(white, 0.4), [-1, 0.6, 6.3]),
    tube([0.05, 0.05, 0.58], base, [-1, 0.3, 6.3], 10),
    tube([0.24, 0.26, 0.04], base, [-1, 0.02, 6.3]),
    tube([0.08, 0.06, 0.13], matte(good), [-0.9, 0.69, 6.25], 16),
    tube([0.08, 0.06, 0.13], matte(zones.write), [-1.15, 0.69, 6.4], 16),
  );
  return { root: group(...seats, table) };
}
