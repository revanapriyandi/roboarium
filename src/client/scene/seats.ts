// Where the visitor can sit down, on the ground floor and on the floors above it.
import { rightOf } from './house.ts';
import { MEETING } from './plans.ts';
import { DESKS, PLACES, ROOMS } from './places.ts';
import { SEATS as DESK_COUNT } from './floors.ts';

export interface Seat {
  x: number;
  z: number;
  /** Which way one looks there. 0 is towards the street. */
  turn: number;
  /** Of the cushion, in metres. */
  high: number;
}

const SOFA = 0.47;
const sofa = (x: number, z: number): Seat[] =>
  [-0.95, 0, 0.95].map((aside) => ({ x: x + aside, z: z + 0.08, turn: 0, high: SOFA }));

const HALL_SOFAS = [...sofa(-6.6, -2.5), ...sofa(-6.6, 0.6)];
const WING_SOFAS = [-3.4, 3.4].flatMap((z) => sofa(rightOf(false) + 3.4, z));
const POUFS = PLACES.rest.map(({ x, z, turn }): Seat => ({ x, z, turn, high: 0.42 }));
const STOOLS = [6.1, 7.2, 8.3].map((x): Seat => ({ x, z: 5.45, turn: 0, high: 0.76 }));
/** For guests of an office, in front of the desk, so one looks at who works there. */
const GUESTS = ROOMS.zs.map((_, room): Seat => {
  const [x, z] = DESKS[DESK_COUNT + room]!;
  return { x: x - 0.4, z: z + 1.5, turn: Math.PI, high: 0.42 };
});

export function seatsOf(level: number, hasWing: boolean): Seat[] {
  if (!level) return [MEETING.seat, ...HALL_SOFAS, ...(hasWing ? WING_SOFAS : [])];
  return hasWing ? [...POUFS, ...STOOLS, ...GUESTS] : [...POUFS, ...STOOLS];
}

const REACH = 1.25;

/** The closest free one within reach. `taken` are the robots around, with their size. */
export function seatNear(
  seats: Seat[],
  { x, z }: { x: number; z: number },
  taken: [x: number, z: number, radius: number][],
): Seat | null {
  let [best, away]: [Seat | null, number] = [null, REACH];
  for (const seat of seats) {
    const distance = Math.hypot(seat.x - x, seat.z - z);
    const isFree = taken.every(([atX, atZ]) => Math.hypot(atX - seat.x, atZ - seat.z) > 0.6);
    if (distance < away && isFree) [best, away] = [seat, distance];
  }
  return best;
}
