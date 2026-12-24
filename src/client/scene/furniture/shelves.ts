import { Group } from 'three';

import { box, matte } from '../kit.ts';
import type { Palette } from '../palette.ts';
import { dice } from '../world/dice.ts';
import type { Furniture } from './furniture.ts';

export function shelvesOf({ wood, zones, paper, signal, alarm, good }: Palette): Furniture {
  const [frame, random] = [matte(wood, 0.75), dice(11)];
  const spines = [zones.read, zones.write, paper, signal, good, alarm, zones.think].map((c) =>
    matte(c),
  );
  const root = new Group();
  for (const x of [-7.7, -5.8, -3.9]) {
    root.add(
      ...[-0.9, 0.9].map((side) => box([0.08, 3, 0.55], frame, [x + side, 1.5, -6.55])),
      ...[0.12, 1.02, 1.92, 2.92].map((y) => box([1.8, 0.07, 0.55], frame, [x, y, -6.55])),
    );
    for (const y of [0.16, 1.06, 1.96]) {
      for (let at = x - 0.8; at < x + 0.68;) {
        const [wide, high] = [0.08 + random() * 0.09, 0.46 + random() * 0.26];
        const spine = spines[Math.floor(random() * spines.length)]!;
        const book = box([wide, high, 0.36], spine, [at + wide / 2, y + high / 2, -6.5], 0.012);
        if (random() > 0.9) book.rotation.z = -0.16;
        root.add(book);
        at += wide + 0.012 + (random() > 0.86 ? 0.22 : 0);
      }
    }
  }
  return { root };
}
