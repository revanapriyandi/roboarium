import { box, group, matte, type Vec } from '../kit.ts';
import type { Palette } from '../palette.ts';
import { dice } from '../world/dice.ts';
import type { Furniture } from './furniture.ts';

export function thinkingWallOf({ paper, metal, zones, signal, alarm }: Palette): Furniture {
  const random = dice(5);
  const notes = Array.from({ length: 14 }, (_, i) => {
    const colour = [signal, zones.write, zones.test, zones.run, alarm][i % 5]!;
    const at: Vec = [
      -1.3 + (i % 7) * 0.68 + random() * 0.14,
      2.5 - Math.floor(i / 7) * 0.72,
      -6.68,
    ];
    const note = box([0.38, 0.38, 0.02], matte(colour), at, 0.008);
    note.rotation.z = (random() - 0.5) * 0.24;
    return note;
  });
  for (const note of notes) note.castShadow = false;
  const root = group(
    box([5.3, 2.1, 0.08], matte(metal, 0.4), [0.75, 2.1, -6.8]),
    box([5.05, 1.86, 0.06], matte(paper, 0.5), [0.75, 2.1, -6.76]),
    ...notes,
  );
  return {
    root,
    tick: (time, _, busy) => {
      notes.forEach((note, i) => {
        note.position.z = -6.68 + Math.max(Math.sin(time * 0.9 + i * 2.1), 0) * 0.16 * busy;
      });
    },
  };
}
