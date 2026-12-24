// The plan of the stairs in the core of the building: two flights for every floor. The inner
// one leads up from a floor to the landing half way, and the outer one from there to the next.
import { STOREY } from './house.ts';
import type { Box } from './world/solids.ts';

export const STAIRS = { left: -12.85, right: -10.3, back: -5.45, front: 1.95 };
/** Between these two, one goes up or down. Before and behind are the landings. */
export const FLIGHT = { from: -3.7, to: 0.5, middle: -11.65 };
export const STAIR_DOOR = { z: -4.55, half: 0.6 };

export const isOnStairs = (x: number, z: number): boolean =>
  x > STAIRS.left && x < STAIRS.right && z > STAIRS.back && z < STAIRS.front;

/** The height of the stairs there that is closest to where somebody is now. */
export function stairHeight(x: number, z: number, now: number): number {
  const share = Math.min(Math.max((z - FLIGHT.from) / (FLIGHT.to - FLIGHT.from), 0), 1);
  const above = ((x > FLIGHT.middle ? share : 2 - share) * STOREY) / 2;
  return Math.max(Math.round((now - above) / STOREY) * STOREY + above, 0);
}

/** Walls around the stairs, the rail between the flights, and what closes both ends. */
export function stairBoxes(level: number, highest: number): Box[] {
  const { left, right, back, front } = STAIRS;
  const { from, to, middle } = FLIGHT;
  const line = (fromX: number, fromZ: number, toX: number, toZ: number): Box => [
    (fromX + toX) / 2,
    (fromZ + toZ) / 2,
    Math.abs(toX - fromX) / 2 + 0.04,
    Math.abs(toZ - fromZ) / 2 + 0.04,
  ];
  return [
    line(left, back, left, front),
    line(left, back, right, back),
    line(left, front, right, front),
    line(middle, from, middle, to),
    ...(level === 0 ? [line(left, from, middle, from)] : []),
    ...(level >= highest ? [line(middle, from, right, from)] : []),
  ];
}
