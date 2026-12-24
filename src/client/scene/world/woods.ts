// Where trees stand. Drawing them is the job of trees.ts.
import { PARKS } from './blocks.ts';
import { dice } from './dice.ts';
import { BLOCK, isFree, LOTS, PITCH, type Point, STREET, STREETS } from './lots.ts';

const CURB = STREET.wide / 2 + 0.9;

/** Along the streets, but never in front of a workshop, where they would hide it. */
function streetTrees(): Point[] {
  const across = STREETS.across.flatMap((z) =>
    [-3, -2, -1, 0, 1, 2, 3].map((column): Point => [column * PITCH.x - 12, z + CURB]),
  );
  const along = STREETS.along.flatMap((x) =>
    [-3, -2, -1, 0, 1, 2].flatMap((row) =>
      [-11, -3, 5].flatMap((z): Point[] => [
        [x - CURB, row * PITCH.z + z],
        [x + CURB, row * PITCH.z + z],
      ]),
    ),
  );
  return [...across, ...along];
}

function parkTrees(): Point[] {
  const random = dice(29);
  return PARKS.flatMap(([x, z]) =>
    Array.from({ length: 17 }, (): Point => [
      x + (random() - 0.5) * (BLOCK.wide - 3),
      z + (random() - 0.5) * (BLOCK.deep - 3),
    ]),
  ).filter(isFree);
}

function grove([x, z]: Point): Point[] {
  const random = dice(Math.abs(x * 3 + z * 5) + 13);
  return Array.from({ length: 14 }, (): Point => [
    x + (random() - 0.5) * 21,
    z + (random() - 0.5) * 14,
  ]);
}

export const TREES = [...streetTrees(), ...parkTrees()];
/** A small park on every lot, until a project moves in. */
export const GROVES = LOTS.map(grove);
