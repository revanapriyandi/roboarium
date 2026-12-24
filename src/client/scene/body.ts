// Puts a robot together: head, body, arms, the wheel it rolls on, and what it holds.
import { CapsuleGeometry, CylinderGeometry, Group, type Mesh, SphereGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { bake } from './bake.ts';
import type { Face } from './face.ts';
import { headOf } from './head.ts';
import { group } from './kit.ts';
import type { Look } from './looks.ts';
import { type Paint, paintOf, part } from './paint.ts';

export type Held = 'book' | 'board' | 'nothing';

export interface Parts {
  root: Group;
  head: Group;
  arms: [right: Group, left: Group];
  wheel: Mesh;
  held: Record<Exclude<Held, 'nothing'>, Group>;
  face: Face;
  paint: Paint;
}

function armOf(side: number, { skin, trim }: Paint): Group {
  const arm = new Group();
  arm.position.set(side * 0.38, 1.32, 0);
  arm.add(
    part(new CapsuleGeometry(0.075, 0.34, 4, 12), skin, [0, -0.2, 0]),
    part(new SphereGeometry(0.09, 16, 12), trim, [0, -0.44, 0]),
  );
  return arm;
}

function chestOf({ head }: Look, { skin, trim, glow, dark }: Paint): Mesh[] {
  const isSoft = head === 'round' || head === 'egg';
  const chest = isSoft
    ? new CapsuleGeometry(0.31, 0.16, 10, 32).scale(1, 1, 0.8)
    : new RoundedBoxGeometry(0.62, 0.7, 0.44, 5, 0.18);
  const badge = new RoundedBoxGeometry(0.2, 0.11, 0.04, 3, 0.02);
  return [
    part(chest, skin, [0, 1.1, 0]),
    part(new CylinderGeometry(0.2, 0.2, 0.09, 28), trim, [0, 1.47, 0]),
    part(new CylinderGeometry(0.22, 0.1, 0.36, 24), trim, [0, 0.62, 0]),
    part(new CylinderGeometry(0.09, 0.2, 0.18, 24), dark, [0, 0.36, 0]),
    part(badge, glow, [0, 1.2, isSoft ? 0.24 : 0.21]),
  ];
}

function bookOf({ trim, skin }: Paint): Group {
  const book = new Group();
  for (const side of [-1, 1]) {
    const cover = part(new RoundedBoxGeometry(0.3, 0.38, 0.03, 2, 0.012), trim, [
      side * 0.145,
      0,
      0,
    ]);
    const page = part(new RoundedBoxGeometry(0.27, 0.34, 0.03, 2, 0.012), skin, [
      side * 0.14,
      0,
      0.02,
    ]);
    for (const leaf of [cover, page]) leaf.rotation.y = -side * 0.3;
    book.add(cover, page);
  }
  book.position.set(0, 1.12, 0.52);
  // Open towards the robot, so that others see the cover.
  book.rotation.set(-0.5, Math.PI, 0, 'YXZ');
  return book;
}

function boardOf({ trim, skin, dark }: Paint): Group {
  const board = new Group();
  board.add(
    part(new RoundedBoxGeometry(0.36, 0.46, 0.03, 2, 0.012), trim, [0, 0, 0]),
    part(new RoundedBoxGeometry(0.3, 0.36, 0.03, 2, 0.01), skin, [0, -0.02, -0.02]),
    part(new RoundedBoxGeometry(0.14, 0.05, 0.05, 2, 0.01), dark, [0, 0.21, -0.01]),
  );
  board.position.set(-0.18, 1.08, 0.5);
  board.rotation.x = 0.55;
  return board;
}

/** One mesh per paint, and a group around it that can grow and shrink. */
function holding(thing: Group): Group {
  const [at, turn] = [thing.position.clone(), thing.rotation.clone()];
  thing.position.set(0, 0, 0);
  thing.rotation.set(0, 0, 0);
  const root = bake(thing);
  root.position.copy(at);
  root.rotation.copy(turn);
  return root;
}

export function assemble(look: Look): Parts {
  const paint = paintOf(look);
  const { parts, face } = headOf(look, paint);
  const head = new Group();
  head.position.y = 1.52;
  head.add(...parts);
  const arms: Parts['arms'] = [armOf(1, paint), armOf(-1, paint)];
  const wheel = part(new SphereGeometry(0.2, 20, 12).scale(0.62, 1, 1), paint.dark, [0, 0.2, 0]);
  const held = { book: holding(bookOf(paint)), board: holding(boardOf(paint)) };
  const root = new Group();
  root.add(head, ...arms, wheel, bake(group(...chestOf(look, paint))), held.book, held.board);
  return { root, head, arms, wheel, held, face, paint };
}
