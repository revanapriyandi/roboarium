import { type Group, IcosahedronGeometry } from 'three';

import { group, type matte, solid, tube } from '../kit.ts';

type Colour = ReturnType<typeof matte>;

/** A plant in a pot. The root stands on the floor, or on a table when it is small. */
export function plantOf(pot: Colour, leaf: Colour, size: number): Group {
  const leaves = Array.from({ length: 7 }, (_, i) => {
    const [angle, up] = [i * 2.4, 0.75 + (i % 3) * 0.24];
    const one = solid(new IcosahedronGeometry(0.3, 1), leaf, [
      Math.cos(angle) * 0.24,
      up,
      Math.sin(angle) * 0.24,
    ]);
    one.scale.set(0.55, 1.2, 0.55);
    one.rotation.set(Math.sin(angle) * 0.5, 0, -Math.cos(angle) * 0.5);
    return one;
  });
  const root = group(tube([0.26, 0.2, 0.46], pot, [0, 0.23, 0], 20), ...leaves);
  root.scale.setScalar(size);
  return root;
}
