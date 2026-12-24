// The outer walls of the open floor for somebody on foot: a sill, glass, and frames. A camera in
// the air sees low rails there instead.
import type { Group } from 'three';

import { bake } from './bake.ts';
import { STOREY } from './house.ts';
import { box, group, matte } from './kit.ts';
import type { Palette } from './palette.ts';
import { glassOf, type Line } from './rails.ts';

const [SILL, TOP] = [0.42, 3.25];
const BAY = 2.6;

/** `isFull` is glass down to the floor, as for a lobby. */
export function windowsOf(palette: Palette, lines: Line[], isFull: boolean): Group {
  const { plaster, ink } = palette;
  const [wall, frame, glass] = [matte(plaster, 0.95), matte(ink, 0.5), glassOf(palette)];
  const sill = isFull ? 0.08 : SILL;
  const parts = lines.flatMap(([fromX, fromZ, toX, toZ]) => {
    const isAcross = fromZ === toZ;
    const long = isAcross ? toX - fromX : toZ - fromZ;
    const [x, z] = [(fromX + toX) / 2, (fromZ + toZ) / 2];
    const size = (thick: number, high: number): [number, number, number] =>
      isAcross ? [long, high, thick] : [thick, high, long];
    const bays = Math.max(Math.round(long / BAY), 1);
    const posts = Array.from({ length: bays + 1 }, (_, i) => {
      const at = (i / bays - 0.5) * long;
      const [postX, postZ] = isAcross ? [x + at, z] : [x, z + at];
      return box([0.1, TOP - sill, 0.1], frame, [postX, (TOP + sill) / 2, postZ], 0.01);
    });
    return [
      box(size(0.2, sill), isFull ? frame : wall, [x, sill / 2, z], 0.01),
      box(size(0.05, TOP - sill), glass, [x, (TOP + sill) / 2, z], 0.01),
      box(size(0.2, STOREY - TOP), wall, [x, (STOREY + TOP) / 2, z], 0.01),
      ...posts,
    ];
  });
  return bake(group(...parts));
}
