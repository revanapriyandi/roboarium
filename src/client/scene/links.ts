// A red spark runs between two robots that change the same file.
import { Group, type Vector3 } from 'three';

import { ball, lit } from './kit.ts';
import type { Palette } from './palette.ts';

const BEADS = 12;

export function createLinks({ alarm }: Palette) {
  const root = new Group();
  const paint = lit(alarm, 1.5);
  const pairs: { ids: [string, string]; beads: ReturnType<typeof ball>[] }[] = [];
  return {
    root,
    show: (wanted: [string, string][]): void => {
      while (pairs.length > wanted.length) root.remove(...pairs.pop()!.beads);
      wanted.forEach((ids, i) => {
        if (pairs[i]) pairs[i].ids = ids;
        else {
          const beads = Array.from({ length: BEADS }, () => ball(0.07, paint, [0, 0, 0]));
          for (const bead of beads) bead.castShadow = false;
          root.add(...beads);
          pairs.push({ ids, beads });
        }
      });
    },
    tick: (time: number, whereIs: (id: string) => Vector3 | null): void => {
      for (const { ids, beads } of pairs) {
        const [a, b] = ids.map(whereIs);
        beads.forEach((bead, i) => {
          bead.visible = Boolean(a && b);
          if (!a || !b) return;
          const way = (i / BEADS + time * 0.18) % 1;
          bead.position.lerpVectors(a, b, way);
          bead.position.y = 2.1 + Math.sin(way * Math.PI) * 1.5;
          bead.scale.setScalar(0.4 + Math.sin(way * Math.PI) * 0.8);
        });
      }
    },
  };
}
