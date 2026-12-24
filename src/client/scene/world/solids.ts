// What nobody can walk through, and how high the ground is.
import { DESKS, PLACES, TOWER } from '../places.ts';
import { BUILDINGS } from './blocks.ts';
import { HALL, LAKE, LAMPS, LEVEL, LOTS, type Point } from './lots.ts';
import { GROVES, TREES } from './woods.ts';

export type Circle = [x: number, z: number, radius: number];
type Box = [x: number, z: number, halfWide: number, halfDeep: number];

export interface Solids {
  boxes: Box[];
  circles: Circle[];
}

/** Measured from the middle of a workshop. */
const WALLS_AND_FURNITURE: Box[] = [
  [0, -7.1, 10.2, 0.15],
  [-10.1, 0, 0.15, 7.1],
  [-5.8, -6.55, 2.85, 0.3], // shelves
  [0.75, -6.8, 2.65, 0.1], // wall for thinking
  [7.2, -6.3, 2.35, 0.55], // servers
  [7.5, 6.3, 2, 0.4], // coffee bar
  [-9.2, -0.4, 0.48, 2.7], // table with devices
  ...DESKS.map(([x, z]): Box => [x, z, 0.95, 0.48]),
];
const ROUND_THINGS: Circle[] = [
  [0, 0, TOWER.radius],
  [-1, 6.3, 0.4], // little table
  // plants
  [-9.3, 6.3, 0.3],
  [9.6, 6.35, 0.3],
  [-2.3, -6.4, 0.3],
  // stools
  [6.1, 5.45, 0.24],
  [7.2, 5.45, 0.24],
  [8.3, 5.45, 0.24],
  ...PLACES.rest.map(({ x, z }): Circle => [x, z, 0.5]),
];
const STEPS = { x: 1.7, wide: 1.3, end: 11.5, height: -0.13 };

const trunk = ([x, z]: Point): Circle => [x, z, 0.3];
const ALWAYS: Circle[] = [
  [LAKE.x, LAKE.z, LAKE.radius + 1],
  ...TREES.map(trunk),
  ...LAMPS.map(([x, z]): Circle => [x, z, 0.12]),
];

const OFFICES = BUILDINGS.map(({ x, z, wide, deep }): Box => [x, z, wide / 2, deep / 2]);

/** Workshops stand on the lots that are taken, and trees on the others. */
export function solidsOf(isTaken: (lot: number) => boolean): Solids {
  const solids: Solids = { boxes: [...OFFICES], circles: [...ALWAYS] };
  LOTS.forEach(([lotX, lotZ], lot) => {
    if (!isTaken(lot)) return void solids.circles.push(...GROVES[lot]!.map(trunk));
    for (const [x, z, wide, deep] of WALLS_AND_FURNITURE) {
      solids.boxes.push([x + lotX, z + lotZ, wide, deep]);
    }
    for (const [x, z, radius] of ROUND_THINGS) solids.circles.push([x + lotX, z + lotZ, radius]);
  });
  return solids;
}

/** Moves a body of this radius to the nearest free side, so that it slides along things. */
export function pushOut(at: { x: number; z: number }, solids: Solids, radius: number): void {
  for (const [x, z, reach] of solids.circles) {
    const [aside, ahead] = [at.x - x, at.z - z];
    const [away, wanted] = [Math.hypot(aside, ahead), reach + radius];
    if (away >= wanted) continue;
    at.x = x + (away ? (aside / away) * wanted : wanted);
    at.z = z + (away ? (ahead / away) * wanted : 0);
  }
  for (const [x, z, wide, deep] of solids.boxes) {
    const [aside, ahead] = [at.x - x, at.z - z];
    const edgeX = Math.min(Math.max(aside, -wide), wide);
    const edgeZ = Math.min(Math.max(ahead, -deep), deep);
    const away = Math.hypot(aside - edgeX, ahead - edgeZ);
    if (away >= radius) continue;
    if (away) {
      at.x = x + edgeX + ((aside - edgeX) / away) * radius;
      at.z = z + edgeZ + ((ahead - edgeZ) / away) * radius;
    } else if (wide - Math.abs(aside) < deep - Math.abs(ahead)) {
      at.x = x + (aside < 0 ? -1 : 1) * (wide + radius);
    } else {
      at.z = z + (ahead < 0 ? -1 : 1) * (deep + radius);
    }
  }
}

/** The floor of a workshop lies higher than the meadow, with steps in front. */
export function heightAt(x: number, z: number, isTaken: (lot: number) => boolean): number {
  for (const [lot, [lotX, lotZ]] of LOTS.entries()) {
    if (!isTaken(lot)) continue;
    const [aside, ahead] = [x - lotX, z - lotZ];
    if (Math.abs(aside) < HALL.halfWide && Math.abs(ahead) < HALL.halfDeep) return 0;
    const isOnSteps = Math.abs(aside - STEPS.x) < STEPS.wide && ahead > 0 && ahead < STEPS.end;
    if (isOnSteps) return STEPS.height;
  }
  return LEVEL;
}
