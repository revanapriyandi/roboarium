import { Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';

import { createSheet, drawIcon } from '../glyph.ts';
import { box, group, matte } from '../kit.ts';
import type { Palette } from '../palette.ts';
import type { Furniture } from './furniture.ts';

/** The carpet at the entrance, where agents wait for you. The only yellow in the room. */
export function counterOf({ signal, ink }: Palette): Furniture {
  const sign = createSheet(1.5, [256, 256]);
  sign.write('here', (pen, wide, high) => {
    pen.strokeStyle = ink;
    drawIcon(pen, 'said', wide / 2, high / 2, 190);
  });
  sign.mesh.rotation.x = -Math.PI / 2;
  sign.mesh.position.set(3.25, 0.06, 5.45);
  const border = new Mesh(
    new PlaneGeometry(4.5, 1.86).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: signal, roughness: 0.95 }),
  );
  border.position.set(1.7, 0.052, 5.4);
  border.receiveShadow = true;
  return {
    root: group(
      box([4.75, 0.05, 2.1], matte(ink, 0.9), [1.7, 0.025, 5.4], 0.02),
      border,
      sign.mesh,
    ),
  };
}
