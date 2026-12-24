import { box, group, lit, matte, place, tube } from '../kit.ts';
import type { Palette } from '../palette.ts';
import type { Furniture } from './furniture.ts';
import { plantOf } from './plants.ts';

/** Where everybody would meet: a bar with a coffee machine, and plants at the open side. */
export function cafeOf({ wood, white, ink, metal, leaf, isDark }: Palette): Furniture {
  const [oak, top, dark] = [matte(wood, 0.7), matte(white, 0.35), matte(ink, 0.4)];
  const [steel, green, glow] = [
    matte(metal, 0.3),
    matte(leaf, 0.8),
    lit('#ffb347', isDark ? 1.6 : 0.6),
  ];
  const slats = Array.from({ length: 16 }, (_, i) =>
    box([0.09, 0.92, 0.05], oak, [5.75 + i * 0.235, 0.5, 6.62], 0.015),
  );
  const cups = [6.2, 6.42, 6.64].map((x) => tube([0.07, 0.05, 0.13], top, [x, 1.11, 6.3], 16));
  const stools = [6.1, 7.2, 8.3].map((x) =>
    group(
      tube([0.24, 0.24, 0.08], oak, [x, 0.72, 5.45], 20),
      tube([0.03, 0.03, 0.68], steel, [x, 0.36, 5.45], 8),
      tube([0.2, 0.22, 0.04], steel, [x, 0.02, 5.45], 20),
    ),
  );
  return {
    root: group(
      box([3.8, 0.96, 0.62], matte(ink, 0.8), [7.5, 0.48, 6.3]),
      box([4, 0.07, 0.8], top, [7.5, 1, 6.3], 0.03),
      ...slats,
      ...cups,
      ...stools,
      box([0.7, 0.6, 0.42], dark, [8.6, 1.34, 6.3], 0.05),
      box([0.5, 0.05, 0.05], glow, [8.6, 1.5, 6.52], 0.01),
      box([0.5, 0.03, 0.3], steel, [8.6, 1.07, 6.42], 0.01),
      place(plantOf(top, green, 0.55), [7.5, 1.03, 6.3]),
      place(plantOf(top, green, 1.15), [-9.3, 0, 6.3]),
      place(plantOf(top, green, 1), [9.6, 0, 6.35]),
      place(plantOf(top, green, 1), [-2.3, 0, -6.4]),
    ),
  };
}
