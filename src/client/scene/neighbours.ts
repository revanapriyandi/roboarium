// The buildings of others. Anybody can see that they are there, and nobody can look inside.
import { Box3, Group, type Mesh, type Quaternion, type Ray, Vector3 } from 'three';

import { clean } from './clean.ts';
import { createGuard, type Guard } from './guard.ts';
import type { Palette } from './palette.ts';
import type { Words } from './scan.ts';
import { createShell, type Shell } from './shell.ts';
import { dice } from './world/dice.ts';
import { LOTS } from './world/lots.ts';

interface Neighbour {
  root: Group;
  shell: Shell;
  guard: Guard;
}

interface Now {
  time: number;
  passed: number;
  walker: Vector3 | null;
  isPushing: boolean;
  view: Quaternion;
  words: Words;
}

export function createNeighbours(palette: Palette, isCalm: boolean, onRefuse: () => void) {
  const root = new Group();
  const all: Neighbour[] = [];
  const visitor = new Vector3();

  const build = (lot: number): Neighbour => {
    // Made up from the place alone: how large the real one is stays with its owner.
    const random = dice(lot * 31 + 7);
    const shell = createShell(palette);
    const style = Math.floor(random() * 8);
    shell.show(style, 3 + Math.floor(random() * 5), random() > 0.5, random() > 0.3);
    shell.cutAt(shell.height());
    const guard = createGuard(palette, isCalm, false);
    const house = new Group();
    const [x, z] = LOTS[lot]!;
    house.position.set(x, 0, z);
    house.add(shell.root, guard.root);
    root.add(house);
    return { root: house, shell, guard };
  };

  return {
    root,
    count: (): number => all.length,
    /** Your own building stands on the first lot. */
    show: (count: number): void => {
      const wanted = Math.min(Math.max(Math.floor(count) || 0, 0), LOTS.length - 1);
      while (all.length < wanted) all.push(build(all.length + 1));
      while (all.length > wanted) {
        const { root: house } = all.pop()!;
        root.remove(house);
        clean(house);
      }
    },
    isAsking: (): boolean => all.some(({ guard }) => guard.asks()),
    /** Shows a card that belongs to another building. */
    present: (): void => all.forEach(({ guard }) => guard.present()),
    guards: (): { at: Vector3; target: Mesh; home: Vector3 }[] =>
      all.map(({ guard: { at, target }, root: { position } }) => ({ at, target, home: position })),
    tick: ({ time, passed, walker, isPushing, view, words }: Now): void => {
      for (const { root: house, guard } of all) {
        const before = guard.duty();
        if (walker) visitor.subVectors(walker, house.position);
        guard.tick(
          {
            time,
            passed,
            view,
            visitor: walker && visitor,
            isInside: false,
            isNoticed: false,
            isKnocking: false,
            isPushing,
          },
          { pass: '', words },
        );
        if (before === 'scan' && guard.duty() === 'refuse') onRefuse();
      }
    },
    /** How far away the first one is that is hit. */
    hit: (ray: Ray): number | null => {
      const at = new Vector3();
      const distances = all.flatMap(({ root: { position }, shell }) => {
        const size = new Vector3(21, shell.height(), 15);
        const box = new Box3().setFromCenterAndSize(position.clone().setY(size.y / 2), size);
        return ray.intersectBox(box, at) ? [at.distanceTo(ray.origin)] : [];
      });
      return distances.length ? Math.min(...distances) : null;
    },
  };
}
