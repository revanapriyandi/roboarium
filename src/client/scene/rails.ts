// Low glass at the open sides of a floor, so that nobody falls out and everybody can look in.
import { type Group, MeshLambertMaterial } from 'three';

import { bake } from './bake.ts';
import { box, group, matte } from './kit.ts';
import type { Palette } from './palette.ts';

const HIGH = 0.95;

export const glassOf = ({ isDark }: Palette): MeshLambertMaterial =>
  new MeshLambertMaterial({
    color: isDark ? '#5d86a6' : '#bfe3f0',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });

export type Line = [fromX: number, fromZ: number, toX: number, toZ: number];

export function railsOf(palette: Palette, lines: Line[]): Group {
  const [glass, steel] = [glassOf(palette), matte(palette.metal, 0.35)];
  const parts = lines.flatMap(([fromX, fromZ, toX, toZ]) => {
    const [wide, deep] = [Math.abs(toX - fromX), Math.abs(toZ - fromZ)];
    const [x, z] = [(fromX + toX) / 2, (fromZ + toZ) / 2];
    const ends = [
      [fromX, fromZ],
      [toX, toZ],
    ] as const;
    return [
      box([wide + 0.03, HIGH, deep + 0.03], glass, [x, HIGH / 2, z], 0.01),
      box([wide + 0.07, 0.06, deep + 0.07], steel, [x, HIGH, z], 0.02),
      ...ends.map(([atX, atZ]) => box([0.07, HIGH, 0.07], steel, [atX, HIGH / 2, atZ], 0.01)),
    ];
  });
  return bake(group(...parts));
}
