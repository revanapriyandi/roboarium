// The map of the land: nine building lots in a city. Yours is the one in the middle.
export const PITCH = { x: 40, z: 36 };
/** Streets pass in front of the workshops and beside them. */
export const STREET = { wide: 5, x: -17.5, z: 15 };
/** Of the meadow. The floor of a workshop is at zero. */
export const LEVEL = -0.24;
/** How far from the middle of the land the visitor can go. */
export const EDGE = 150;
export const HALL = { halfWide: 10.3, halfDeep: 7.3 };
/** What streets and sidewalks leave of a block, and its middle as seen from its lot. */
export const BLOCK = { x: 2.5, z: -3, wide: 31, deep: 27 };
const HALF = { x: 13, z: 10 };

export type Point = [x: number, z: number];

const GRID: Point[] = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, -1],
  [1, -1],
  [-1, -1],
  [0, 1],
  [1, 1],
  [-1, 1],
];

// ponytail: eight neighbours at most; more of them need a larger map.
export const LOTS: Point[] = GRID.map(([column, row]) => [column * PITCH.x, row * PITCH.z]);
/** The lot of your own building. */
export const HOME: Point = LOTS[0]!;
export const STREETS = {
  /** Where the streets lie that run from left to right, and those from back to front. */
  across: [-2, -1, 0, 1, 2].map((row) => row * PITCH.z + STREET.z),
  along: [-2, -1, 0, 1, 2, 3].map((column) => column * PITCH.x + STREET.x),
};
/** Lamps stand on the far side of the streets that run from left to right. */
export const LAMPS = STREETS.across.flatMap((z) =>
  [-2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5].map((step): Point => [
    step * PITCH.x - 8,
    z + STREET.wide / 2 + 0.7,
  ]),
);
export const LAKE = { x: -77.5, z: -39, radius: 10 };

const isNear = (a: number, b: number, reach: number): boolean => Math.abs(a - b) < reach;

export const isOnLot = ([x, z]: Point): boolean =>
  LOTS.some(([lotX, lotZ]) => isNear(x, lotX, HALF.x) && isNear(z, lotZ, HALF.z));

/** Free for a tree: not on a street, a lot or the water. */
export function isFree([x, z]: Point): boolean {
  const reach = STREET.wide / 2 + 1.6;
  if (STREETS.across.some((at) => isNear(z, at, reach))) return false;
  if (STREETS.along.some((at) => isNear(x, at, reach))) return false;
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.radius + 2) return false;
  return !isOnLot([x, z]);
}
