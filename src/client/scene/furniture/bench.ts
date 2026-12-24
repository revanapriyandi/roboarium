import type { Object3D } from 'three';

import { bake } from '../bake.ts';
import { createSheet, drawIcon } from '../glyph.ts';
import { box, group, lit, matte, place } from '../kit.ts';
import type { Palette } from '../palette.ts';
import type { Furniture } from './furniture.ts';

export interface Bench extends Furniture {
  /** The last result of all tests, for everybody to see. */
  show: (passed: number, failed: number) => void;
  /** Hangs on the left wall, and has to go when the wall goes. */
  wall: Object3D;
}

/** Everything that an app has to run on: how wide and high, and where on the table. */
const DEVICES: [wide: number, high: number, z: number][] = [
  [1.1, 0.68, -2.35],
  [0.24, 0.46, -1.5],
  [0.62, 0.46, -0.95],
  [0.24, 0.46, 0.15],
  [1.1, 0.68, 0.95],
  [0.5, 0.66, 1.9],
];

export function benchOf(palette: Palette): Bench {
  const { metal, white, wood, zones, ink, good, alarm, paper } = palette;
  const [steel, top, dark, oak] = [
    matte(metal, 0.4),
    matte(white, 0.4),
    matte(ink, 0.4),
    matte(wood, 0.7),
  ];
  const screens = DEVICES.map(([wide, high]) =>
    box([0.012, high - 0.06, wide - 0.06], lit(zones.test, 0.6), [0.024, 0, 0], 0.004),
  );
  for (const screen of screens) screen.castShadow = false;
  const devices = DEVICES.map(([wide, high, z], i) => {
    const frame = box([0.04, high, wide], dark, [0, 0, 0], 0.02);
    const stand = box([0.18, 0.03, wide * 0.45], steel, [-0.03, -high / 2 - 0.02, 0], 0.01);
    const one = place(group(bake(group(frame, stand)), screens[i]!), [-9.25, 1.05 + high / 2, z]);
    one.rotation.z = 0.12;
    return one;
  });
  const board = createSheet(2.5, [640, 320]);
  board.mesh.position.set(-9.72, 2.75, -0.4);
  board.mesh.rotation.y = Math.PI / 2;
  const wall = group(box([0.08, 1.45, 2.7], dark, [-9.8, 2.75, -0.4]), board.mesh);
  const root = group(
    bake(
      group(
        box([0.95, 0.08, 5.4], top, [-9.2, 0.96, -0.4], 0.03),
        ...[-2.6, 1.8].map((z) => box([0.8, 0.92, 0.9], oak, [-9.2, 0.46, z], 0.03)),
        box([0.05, 0.6, 3.5], steel, [-9.55, 0.6, -0.4], 0.02),
      ),
    ),
    ...devices,
    wall,
  );
  return {
    root,
    wall,
    show: (passed, failed) =>
      board.write(`${passed}/${failed}`, (pen, wide, high) => {
        pen.font = "700 150px 'Schibsted Grotesk Variable', sans-serif";
        [pen.textAlign, pen.textBaseline] = ['center', 'middle'];
        const sides = [
          { at: wide * 0.28, icon: 'check', number: passed, colour: passed ? good : zones.think },
          { at: wide * 0.74, icon: 'close', number: failed, colour: failed ? alarm : zones.think },
        ] as const;
        for (const { at, icon, number, colour } of sides) {
          pen.strokeStyle = colour;
          drawIcon(pen, icon, at, high * 0.22, 100);
          pen.fillStyle = number ? paper : zones.think;
          pen.fillText(String(number), at, high * 0.66, wide * 0.42);
        }
      }),
    // One screen after the other lights up, as a test goes through all devices.
    tick: (time, _, busy) => {
      screens.forEach(({ material }, i) => {
        const turn = Math.max(Math.sin(time * 3.2 - i * 1.05), 0) ** 3;
        (material as ReturnType<typeof lit>).emissiveIntensity = 0.35 + turn * 1.5 * busy;
      });
    },
  };
}
