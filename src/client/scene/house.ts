// The measures of a building, for everything that stands in it, on it, or moves through it.
import { HALL, LEVEL } from './world/lots.ts';

/** From one floor to the next, in metres. The lobby is level 0, and projects begin at level 1. */
export const STOREY = 4.2;
/** What the offices of the chiefs add on the right. */
export const WING = 6;
/** The way in, at the front. */
export const GATE = { x: 1.7, z: 7.7, half: 1.15 };
/** The left side of the building holds the stairs and the lift, behind the wall of the rooms. */
export const CORE = { left: -13.05, right: -10.2 };
/** In the core. One steps out of it to the right. */
export const LIFT = { x: -11.55, z: 3.2, half: 1.2 };
/** The camera looks this far above the floor. */
export const FOCUS = 0.6;

/** From the street to the door, without a single step. */
export const RAMP = { half: 1.35, from: 11.55, to: 7.65 };
/** The height of the way to the door, at this distance from the middle of the building. */
export const rampHeight = (z: number): number =>
  LEVEL * Math.min(Math.max((z - RAMP.to) / (RAMP.from - RAMP.to), 0), 1);

export const heightOf = (level: number): number => level * STOREY;
/** The floor that somebody at this height stands on. */
export const levelOf = (height: number): number => Math.max(Math.round(height / STOREY), 0);
export const rightOf = (hasWing: boolean): number => HALL.halfWide + (hasWing ? WING : 0);
/** Of the whole building with its core, measured from the middle of the hall. */
export const middleOf = (hasWing: boolean): number => (CORE.left + rightOf(hasWing) + 0.15) / 2;
export const wideOf = (hasWing: boolean): number => rightOf(hasWing) + 0.15 - CORE.left;

/** Which floor somebody looks at who looks at this height. */
export function levelAt(focus: number, highest: number): number {
  const level = Math.round((focus - FOCUS) / STOREY);
  return Math.min(Math.max(level, 0), highest);
}
