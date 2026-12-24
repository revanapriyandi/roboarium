// What a camera beside the visitor may not go through, measured from the middle of the building.
import { Vector3 } from 'three';

import type { Walls } from './eyes.ts';
import { GATE, heightOf, LIFT, rightOf } from './house.ts';
import { isOnStairs, STAIR_DOOR, STAIRS } from './stairwell.ts';
import { HALL, LEVEL } from './world/lots.ts';

export interface Whereabouts {
  level: number;
  /** In the cabin of the lift. */
  isRiding: boolean;
  isInside: boolean;
  hasWing: boolean;
}

const FAR = 1e4;

export function wallsAround(
  { x, z }: Vector3,
  { level, isRiding, isInside, hasWing }: Whereabouts,
): Walls {
  const wall = (left: number, back: number, right: number, front: number, low = LEVEL + 0.2) => ({
    min: new Vector3(left, low, back),
    max: new Vector3(right, isInside && !isOnStairs(x, z) ? heightOf(level) + 3.55 : FAR, front),
  });
  if (isRiding) {
    const near = LIFT.half - 0.25;
    const walls = wall(LIFT.x - near, LIFT.z - near, LIFT.x + near, LIFT.z + near);
    walls.max.y = FAR;
    return walls;
  }
  if (isOnStairs(x, z)) {
    const { left, right, back, front } = STAIRS;
    // In the door the camera is still in the room.
    const isInDoor = Math.abs(z - STAIR_DOOR.z) < STAIR_DOOR.half + 0.2;
    return wall(left + 0.2, back + 0.2, isInDoor ? 0 : right - 0.1, front - 0.2, -1);
  }
  const { halfDeep } = HALL;
  if (isInside) {
    // The camera comes in through the door behind the visitor.
    const isInDoor = level === 0 && Math.abs(x - GATE.x) < GATE.half && z > 2;
    // Whoever goes into the lift is already behind the wall.
    const left = Math.min(-9.8, x - 0.3);
    const front = isInDoor ? FAR : halfDeep - 0.35;
    return wall(left, -6.8, rightOf(hasWing) - 0.4, front, heightOf(level) + 0.25);
  }
  // On the street in front of the building the camera stays there as well.
  return wall(-FAR, z > halfDeep ? halfDeep + 0.6 : -FAR, FAR, FAR);
}
