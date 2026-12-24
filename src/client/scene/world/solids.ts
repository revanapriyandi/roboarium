// What nobody can walk through, and how high the ground is.
import {
  CORE,
  GATE,
  heightOf,
  LIFT,
  middleOf,
  RAMP,
  rampHeight,
  rightOf,
  wideOf,
} from '../house.ts';
import { SEATS } from '../floors.ts';
import { DESKS, PLACES, TOWER } from '../places.ts';
import { isOnStairs, STAIR_DOOR, stairBoxes, stairHeight } from '../stairwell.ts';
import { LOBBY_BOXES, LOBBY_CIRCLES, OFFICE_BOXES } from '../plans.ts';
import { BUILDINGS } from './blocks.ts';
import { HALL, HOME, LAKE, LAMPS, LEVEL, LOTS, type Point } from './lots.ts';
import { GROVES, TREES } from './woods.ts';

/** Whoever stands higher than `top` stands on it. Without one, it is as high as a wall. */
export type Circle = [x: number, z: number, radius: number, top?: number];
export type Box = [x: number, z: number, halfWide: number, halfDeep: number, top?: number];

export interface Solids {
  boxes: Box[];
  circles: Circle[];
}

/** Where the visitor is, and what stands there. */
export interface Place {
  /** 0 for the lobby and the whole land around the building. */
  level: number;
  hasWing: boolean;
  /** The number of the highest floor. */
  highest: number;
  isGateOpen: boolean;
  /** How high the files of this floor are piled up. */
  pile: number;
  neighbours: number;
}

/** Measured from the middle of a floor. */
const FURNITURE: Box[] = [
  [-5.8, -6.55, 2.85, 0.3], // shelves
  [0.75, -6.8, 2.65, 0.1], // wall for thinking
  [7.2, -6.3, 2.35, 0.55], // servers
  [7.5, 6.3, 2, 0.4, 1.04], // coffee bar
  [-9.2, -0.4, 0.48, 2.7], // table with devices
  ...DESKS.slice(0, SEATS).map(([x, z]): Box => [x, z, 0.95, 0.48, 0.93]),
];
const ROUND_THINGS: Circle[] = [
  [0, 0, TOWER.radius, 0.28],
  [-1, 6.3, 0.4, 0.63], // little table
  // plants
  [-9.3, 6.3, 0.3],
  [9.6, 6.35, 0.3],
  [-2.3, -6.4, 0.3],
  // stools
  [6.1, 5.45, 0.24, 0.76],
  [7.2, 5.45, 0.24, 0.76],
  [8.3, 5.45, 0.24, 0.76],
  ...PLACES.rest.map(({ x, z }): Circle => [x, z, 0.5, 0.45]),
];

const trunk = ([x, z]: Point): Circle => [x, z, 0.3];
const ALWAYS: Circle[] = [
  [LAKE.x, LAKE.z, LAKE.radius + 1],
  ...TREES.map(trunk),
  ...LAMPS.map(([x, z]): Circle => [x, z, 0.12]),
];

const OFFICES = BUILDINGS.map(({ x, z, wide, deep }): Box => [x, z, wide / 2, deep / 2]);

/** A wall from one point to another, along one of the two directions. */
const wall = (fromX: number, fromZ: number, toX: number, toZ: number): Box => [
  (fromX + toX) / 2,
  (fromZ + toZ) / 2,
  Math.abs(toX - fromX) / 2 + 0.15,
  Math.abs(toZ - fromZ) / 2 + 0.15,
];

/** Walls and rails around a floor. Only the lobby has a way out. */
function hullOf({ level, hasWing, isGateOpen, highest }: Place): Box[] {
  const [left, right, front] = [-10.1, rightOf(hasWing), HALL.halfDeep];
  const hull = [
    wall(CORE.left, -7.1, right, -7.1),
    wall(CORE.left, -7.1, CORE.left, front),
    // The door to the stairs is between these two.
    wall(left, -7.1, left, STAIR_DOOR.z - STAIR_DOOR.half - 0.15),
    wall(left, STAIR_DOOR.z + STAIR_DOOR.half + 0.15, left, front),
    ...stairBoxes(level, highest),
    wall(right, -7.1, right, front),
  ];
  if (level) return [...hull, wall(CORE.left, front, right, front)];
  const sides = [
    wall(CORE.left, front, GATE.x - GATE.half - 0.15, front),
    wall(GATE.x + GATE.half + 0.15, front, right, front),
  ];
  if (!isGateOpen) sides.push(wall(GATE.x - GATE.half, front, GATE.x + GATE.half, front));
  return [...hull, ...sides, [LIFT.x, LIFT.z, LIFT.half, LIFT.half]];
}

function furnitureOf({ level, hasWing, pile }: Place): Solids {
  if (!level) return { boxes: LOBBY_BOXES, circles: LOBBY_CIRCLES };
  const boxes = hasWing ? [...FURNITURE, ...OFFICE_BOXES] : FURNITURE;
  const circles: Circle[] = pile > 0.3 ? [...ROUND_THINGS, [0, 0, 1.68, pile]] : ROUND_THINGS;
  return { boxes, circles };
}

/** On a floor there is only the floor. In the lobby there is the whole land as well. */
export function solidsOf(place: Place): Solids {
  const [atX, atZ] = HOME;
  const { boxes, circles } = furnitureOf(place);
  const own: Solids = {
    boxes: [...hullOf(place), ...boxes].map(([x, z, ...size]) => [x + atX, z + atZ, ...size]),
    circles: circles.map(([x, z, ...size]) => [x + atX, z + atZ, ...size]),
  };
  if (place.level) return own;
  own.boxes.push(...OFFICES);
  own.circles.push(...ALWAYS);
  LOTS.forEach(([x, z], lot) => {
    if (!lot) return;
    if (lot > place.neighbours) own.circles.push(...GROVES[lot]!.map(trunk));
    // As if every neighbour had a wing. It is too narrow beside them to notice.
    else own.boxes.push([x + middleOf(true), z, wideOf(true) / 2, HALL.halfDeep + 0.4]);
  });
  return own;
}

/** What a step alone can take, without a jump. */
const STRIDE = 0.32;

/** The top of what is below this point, for somebody whose feet are this high above the floor. */
export function supportAt(at: { x: number; z: number }, solids: Solids, feet: number): number {
  let best = 0;
  const take = (top: number | undefined): void => {
    if (top !== undefined && top > best && top <= feet + STRIDE) best = top;
  };
  for (const [x, z, radius, top] of solids.circles) {
    if (Math.hypot(at.x - x, at.z - z) < radius + 0.08) take(top);
  }
  for (const [x, z, wide, deep, top] of solids.boxes) {
    if (Math.abs(at.x - x) < wide + 0.08 && Math.abs(at.z - z) < deep + 0.08) take(top);
  }
  return best;
}

/**
 * Moves a body of this radius to the nearest free side, so that it slides along things. What is
 * lower than the feet is not in the way.
 */
export function pushOut(
  at: { x: number; z: number },
  solids: Solids,
  radius: number,
  feet = 0,
): void {
  const isBelow = (top: number | undefined): boolean => top !== undefined && top <= feet + STRIDE;
  for (const [x, z, reach, top] of solids.circles) {
    if (isBelow(top)) continue;
    const [aside, ahead] = [at.x - x, at.z - z];
    const [away, wanted] = [Math.hypot(aside, ahead), reach + radius];
    if (away >= wanted) continue;
    at.x = x + (away ? (aside / away) * wanted : wanted);
    at.z = z + (away ? (ahead / away) * wanted : 0);
  }
  for (const [x, z, wide, deep, top] of solids.boxes) {
    if (isBelow(top)) continue;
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

/** The lobby lies a little higher than the meadow. `now` tells which of the stairs somebody is on. */
export function heightAt(x: number, z: number, { level, hasWing }: Place, now: number): number {
  const [aside, ahead] = [x - HOME[0], z - HOME[1]];
  if (isOnStairs(aside, ahead)) return stairHeight(aside, ahead, now);
  if (level) return heightOf(level);
  const isIn = aside > -HALL.halfWide && aside < rightOf(hasWing);
  if (isIn && Math.abs(ahead) < HALL.halfDeep) return 0;
  const isOnRamp = Math.abs(aside - GATE.x) < RAMP.half && ahead > 0 && ahead < RAMP.from;
  return isOnRamp ? rampHeight(ahead) : LEVEL;
}
