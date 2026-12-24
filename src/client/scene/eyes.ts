// The camera of a visitor on foot: behind their shoulder, or in their eyes. It never goes through
// a wall, but comes closer instead.
import { Spherical, Vector3 } from 'three';

import type { Comfort } from './comfort.ts';
import { ease } from './kit.ts';
import type { Turn } from './look.ts';
import { nearest } from './places.ts';
import { pull, springAt } from './spring.ts';

const HIGH = 1.62;
/** How much higher the camera is behind the visitor, and how much lower for one who sits. */
const [OVER, SITTING] = [0.22, 0.42];
/** Radians for every point that the mouse moves, and for a second with an arrow key. */
const TURN = { mouse: 0.002, key: 1.5 };
const STRAIGHT = { up: 2.7, down: 0.45 };
const BOB = { high: 0.03, perMetre: 4.4 };
/** What the wheel can do before it goes into the eyes, and how far away it gets. */
const [CLOSEST, FARTHEST] = [1.1, 6];
/** How soon after looking around the camera follows again, and how fast. */
const [REST, FOLLOW] = [0.9, 1.1];
/** Closer than this, the visitor would be in their own way. */
export const BODY = 0.9;

/** The walls around the visitor, in the world. */
export interface Walls {
  min: Vector3;
  max: Vector3;
}

export interface Step {
  passed: number;
  at: Vector3;
  look: Turn;
  /** From -1 for left to 1 for right, with the arrow keys. */
  sideways: number;
  isSitting: boolean;
  walls: Walls | null;
  comfort: Comfort;
}

/** How far one can go from a point in a direction before a wall comes, from 0 to 1. */
export function reachIn({ min, max }: Walls, from: Vector3, way: Vector3): number {
  let share = 1;
  for (const axis of ['x', 'y', 'z'] as const) {
    const edge = way[axis] > 0 ? max[axis] : min[axis];
    if (Math.abs(way[axis]) > 1e-6) share = Math.min(share, (edge - from[axis]) / way[axis]);
  }
  return Math.max(share, 0);
}

export function createEyes(isCalm: boolean) {
  const [round, wish] = [new Spherical(1, 1.36, 0), new Spherical(1, 1.36, 0)];
  const [pivot, offset, last] = [new Vector3(), new Vector3(), new Vector3()];
  let [back, high, gone, pace] = [0, 0, 0, 0];
  const away = springAt(3);
  /** Where the wheel put the camera. Until then it is where the settings say. */
  let zoomed: number | null = null;
  /** Seconds since somebody looked around. */
  let quiet = 0;
  const seen = new Vector3();
  let lower = 0;

  /** Which way to turn by itself, until somebody looks around. */
  let aim: number | null = null;
  const face = (theta: number): void => {
    [wish.theta, wish.phi, round.theta, round.phi] = [theta, 1.36, theta, 1.36];
  };

  return {
    pivot,
    offset,
    /** How far the camera is from the visitor. */
    back: (): number => back,
    face,
    turnTo: (theta: number): void => {
      aim = theta;
    },
    /** Closer above zero, at last into the eyes, and further away below it. */
    zoom: (way: number, comfort: Comfort): void => {
      const from = zoomed ?? comfort.back;
      const next = from * Math.exp(-way);
      if (way > 0 && next < CLOSEST) zoomed = 0;
      else zoomed = Math.min(Math.max(next, CLOSEST), FARTHEST);
    },
    /** Into the eyes of the visitor, or back behind their shoulder. */
    enter: (isIn: boolean): void => {
      zoomed = isIn ? 0 : null;
    },
    /** Goes on looking the way that a camera with this offset looks. */
    from: ({ x, z }: Vector3): void => face(Math.atan2(x, z)),
    tick: (step: Step): void => {
      const { passed, at, look, sideways, isSitting, walls, comfort } = step;
      const turn = TURN.mouse * comfort.mouse;
      wish.theta -= look.x * turn + sideways * TURN.key * passed;
      const [aside, ahead] = [at.x - last.x, at.z - last.z];
      const moved = Math.hypot(aside, ahead);
      // Goes behind the visitor by itself, so that walking needs one hand. Not while somebody looks
      // around, and not when the visitor comes towards the camera.
      if (look.x || look.y) [quiet, aim] = [0, null];
      if (aim !== null) {
        const left = nearest(aim - wish.theta);
        wish.theta += left * ease(4.5, passed);
        if (Math.abs(left) < 0.02) aim = null;
      }
      quiet += passed;
      if (aim === null && back > BODY && quiet > REST && moved > 0.4 * passed && moved < 1) {
        const away = nearest(Math.atan2(-aside, -ahead) - wish.theta);
        if (Math.abs(away) < 2.2) wish.theta += away * ease(FOLLOW, passed);
      }
      const down = look.y * turn * (comfort.isInverted ? -1 : 1);
      wish.phi = Math.min(Math.max(wish.phi - down, STRAIGHT.down), STRAIGHT.up);
      // A little smoother than the hand, without being late.
      const share = isCalm ? 1 : ease(32, passed);
      round.theta += (wish.theta - round.theta) * share;
      round.phi += (wish.phi - round.phi) * share;

      // Stairs become a slope. A lift, or another place, is not a stair.
      high = last.distanceTo(at) > 1.5 ? at.y : high + (at.y - high) * ease(14, passed);
      last.copy(at);
      gone += moved;
      const speed = passed ? Math.min(moved / passed / 2.5, 1) : 0;
      pace += (speed - pace) * ease(8, passed);
      const bob = comfort.hasBob && !isCalm ? Math.sin(gone * BOB.perMetre) * BOB.high * pace : 0;

      // Comes along a moment later, which takes the edges off every start and stop.
      const slack = isCalm || at.distanceTo(seen) > 1.5 ? 1 : ease(34, passed);
      seen.lerp(at, slack);
      lower += ((isSitting ? SITTING : 0) - lower) * ease(5, passed);
      // Glides to where the wheel wants it, also when it is turned again on the way.
      const distance = pull(away, zoomed ?? comfort.back, isCalm ? 1e3 : 10, passed);
      const wanted = distance < 0.05 ? 0 : distance;
      // Behind the visitor it looks a little over their head, right in the middle.
      const above = Math.min(wanted / 2, 1) * OVER;
      pivot.set(seen.x, high + HIGH + above - lower + bob, seen.z);
      offset.setFromSpherical(round).setLength(Math.max(wanted, 0.01));
      const free = offset.length() * (walls ? reachIn(walls, pivot, offset) : 1);
      // Soon towards the visitor when a wall comes, but slowly away from them.
      back += (free - back) * (isCalm ? 1 : ease(free < back ? 26 : 7, passed));
      offset.setLength(Math.max(back, 0.01));
    },
  };
}
