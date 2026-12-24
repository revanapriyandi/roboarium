// Draws the offices around the workshops. Buildings of one style are one mesh.
import { BoxGeometry, type BufferGeometry, Group, Mesh } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { facadeOf, FLOOR, towerOf } from '../facade.ts';
import { matte } from '../kit.ts';
import { BUILDINGS, type Building, STYLES } from './blocks.ts';
import type { Climate } from './climate.ts';
import { dice } from './dice.ts';
import { LEVEL } from './lots.ts';

/** The edge of the roof, and the machines on it. */
function roofOf({ x, z, wide, deep, floors }: Building, random: () => number): BufferGeometry[] {
  const high = floors * FLOOR;
  const box = (w: number, h: number, d: number, atX = 0, atZ = 0) =>
    new BoxGeometry(w, h, d).translate(x + atX, high + h / 2, z + atZ);
  return [
    box(wide + 0.4, 0.4, deep + 0.4),
    box(wide * 0.28, 1.7, deep * 0.3, (random() - 0.5) * wide * 0.5, (random() - 0.5) * deep * 0.4),
    ...(floors > 9 ? [box(0.25, 7, 0.25)] : []),
  ];
}

export function cityOf({ isDark }: Climate): Group {
  const random = dice(83);
  const root = new Group();
  for (let style = 0; style < STYLES; style++) {
    const shapes = BUILDINGS.filter((one) => one.style === style).map(
      ({ x, z, wide, deep, floors }) => towerOf(wide, floors * FLOOR, deep).translate(x, 0, z),
    );
    root.add(new Mesh(mergeGeometries(shapes), facadeOf(style, isDark)));
  }
  const roofs = BUILDINGS.flatMap((one) => roofOf(one, random));
  root.add(new Mesh(mergeGeometries(roofs), matte(isDark ? '#28333b' : '#8d979b', 0.95)));
  root.position.y = LEVEL;
  for (const mesh of root.children) [mesh.castShadow, mesh.receiveShadow] = [true, true];
  return root;
}
