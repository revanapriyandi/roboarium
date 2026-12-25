// How the visitor talks to an agent: with the phone, with the laptop on their knees, at the computer
// of the agent, or face to face where there is no desk. It follows from where they are.
import { DESKS, PLACES } from './places.ts';

export type Manner = 'phone' | 'laptop' | 'computer' | 'lean';

/** Metres to the robot. A step further to get away than to get there, so that it never flutters. */
const [NEAR, GONE] = [2.6, 3.4];
/** Next to the robot, where one sees its screen. */
const BESIDE = { x: 0.95, z: 0.05 };

export interface Meeting {
  isSitting: boolean;
  /** Metres to the robot, or Infinity from another floor. */
  away: number;
  /** The robot stands at a desk. */
  hasDesk: boolean;
}

export function mannerOf({ isSitting, away, hasDesk }: Meeting, was: Manner | null): Manner {
  if (isSitting) return 'laptop';
  const isClose = away < (was === 'lean' || was === 'computer' ? GONE : NEAR);
  return !isClose ? 'phone' : hasDesk ? 'computer' : 'lean';
}

interface Point {
  x: number;
  z: number;
}

const seatOf = (robot: Point): number =>
  PLACES.desk.findIndex(({ x, z }) => Math.abs(x - robot.x) < 0.2 && Math.abs(z - robot.z) < 0.2);

export const isAtDesk = (robot: Point): boolean => seatOf(robot) >= 0;

/**
 * The way to where one sees the work, and what to look at there, measured from the middle of the
 * floor. Without a desk there is no screen: one stays, and looks at the robot.
 */
export function besideOf(robot: Point, visitor: Point): { way: Point[]; screen: Point } {
  const seat = seatOf(robot);
  const desk = DESKS[seat];
  if (!desk) return { way: [], screen: robot };
  // Whoever stands in front of the desk goes round it, where the robots roll as well.
  const isInFront = visitor.z > robot.z + 0.45;
  const round = isInFront ? PLACES.desk[seat]!.via.map(([x, z]) => ({ x, z })).reverse() : [];
  const side = (round[0] ?? visitor).x < robot.x ? -1 : 1;
  return {
    way: [...round, { x: robot.x + side * BESIDE.x, z: robot.z + BESIDE.z }],
    screen: { x: desk[0], z: desk[1] },
  };
}
