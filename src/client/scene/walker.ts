// Takes the visitor through the world: with the keys, or to a point that was clicked.
import { Vector3 } from 'three';

import type { Emote } from '../../shared/city.ts';
import { MOVES } from './emotes.ts';
import { ease } from './kit.ts';
import { nearest } from './places.ts';
import type { Seat } from './seats.ts';
import { createVisitor } from './visitor.ts';
import { EDGE, LEVEL } from './world/lots.ts';
import { pushOut, type Solids, supportAt } from './world/solids.ts';

export const WALK = 1.8; // metres per second
/** Times the pace of walking. */
export const RUN = 2.1;
const RUN_FROM = 8; // metres to a clicked point
const BODY = 0.35;
/** Shorter than any wall is thick, so that a slow computer cannot step through one. */
const STEP = 0.3;
/** Slowly over the highest point, and faster down than up: about 0.75 metres high. */
const [LEAP, GRAVITY, FALL] = [4.1, 11, 17];
/** Further down than this, one does not step but fall. */
const EDGE_OF = 0.12;
const GIVE_UP = 0.4; // seconds without getting on

interface Ground {
  solids: Solids;
  heightAt: (x: number, z: number, now: number) => number;
}

export function createWalker(isCalm: boolean, onStep: (loud: number) => void) {
  const visitor = createVisitor(isCalm, onStep);
  const at = visitor.root.position;
  const [way, before] = [new Vector3(), new Vector3()];
  let goal: Vector3 | null = null;
  let stuck = 0;
  let seat: Seat | null = null;
  /** Of the floor, and of what the feet stand on. That can be a sofa. */
  let [floor, ground] = [LEVEL, LEVEL];
  /** Above the ground, and how fast that grows. */
  let [air, rise] = [0, 0];
  /** From 1 in the moment of landing to 0. */
  let landed = 0;
  let isPushing = false;
  let emote: { name: Emote; since: number } | null = null;
  let pace = 0;
  /** Which way to turn while standing, as towards somebody. */
  let aim: number | null = null;
  at.y = LEVEL;

  const towardsGoal = (): void => {
    if (!goal) return;
    way.subVectors(goal, at).setY(0);
    const left = way.length();
    if (left < 0.15) goal = null;
    way.setLength(Math.min(WALK * (left > RUN_FROM ? RUN : 1), left * 6));
  };

  /** Above the floor. */
  const feet = (): number => ground + air - floor;

  /** On the way to a seat, and on it. */
  const sit = (passed: number, { x, z, turn, high }: Seat): void => {
    const share = ease(7, passed);
    at.x += (x - at.x) * share;
    at.z += (z - at.z) * share;
    [ground, at.y] = [floor, floor];
    visitor.root.rotation.y += nearest(turn - visitor.root.rotation.y) * share;
    visitor.tick(passed, {
      speed: 0,
      turning: 0,
      seat: high,
      flight: null,
      landed: 0,
      emote: null,
    });
  };

  /** Up from the seat, and one step away from it. */
  const standUp = (): void => {
    if (!seat) return;
    at.x = seat.x + Math.sin(seat.turn) * 0.75;
    at.z = seat.z + Math.cos(seat.turn) * 0.75;
    seat = null;
  };

  return {
    root: visitor.root,
    at,
    hold: visitor.hold,
    wear: visitor.wear,
    screen: visitor.screen,
    isSitting: (): boolean => seat !== null,
    /** On the way to a point, and not there yet. */
    isGoing: (): boolean => goal !== null,
    /** Wants to go on, and something is in the way. Also for somebody who slides along it. */
    isPushing: (): boolean => isPushing,
    sitOn: (next: Seat): void => {
      [seat, goal, air, rise] = [next, null, 0, 0];
    },
    standUp,
    play: (name: Emote): void => {
      emote = { name, since: 0 };
    },
    emote: (): Emote | null => emote?.name ?? null,
    speed: (): number => pace,
    faceTo: ({ x, z }: Vector3): void => {
      aim = Math.atan2(x - at.x, z - at.z);
    },
    jump: (): void => {
      if (seat) return standUp();
      if (air === 0) [rise, landed] = [LEAP, 0];
    },
    put: (x: number, z: number, turn: number, y = LEVEL): void => {
      [goal, seat, air, rise] = [null, null, 0, 0];
      [floor, ground] = [y, y];
      at.set(x, y, z);
      visitor.root.rotation.y = turn;
    },
    goTo: (point: Vector3): void => {
      standUp();
      [goal, stuck] = [point.clone(), 0];
    },
    /** Stands still, as in the lift. */
    rest: (passed: number, turn = visitor.root.rotation.y): void => {
      [floor, ground] = [at.y, at.y];
      visitor.root.rotation.y += nearest(turn - visitor.root.rotation.y) * ease(8, passed);
      visitor.tick(passed, {
        speed: 0,
        turning: 0,
        seat: null,
        flight: null,
        landed: 0,
        emote: null,
      });
    },
    /** Walks to a point without looking for things in the way. True when it is there. */
    glide: (passed: number, x: number, z: number): boolean => {
      way.set(x - at.x, 0, z - at.z);
      const left = way.length();
      if (left < 0.06) return true;
      const speed = Math.min(1.7, left * 4 + 0.3);
      at.addScaledVector(way.normalize(), Math.min(speed * passed, left));
      [ground, at.y] = [floor, floor];
      const turn = nearest(Math.atan2(way.x, way.z) - visitor.root.rotation.y);
      visitor.root.rotation.y += turn * ease(9, passed);
      visitor.tick(passed, { speed, turning: 0, seat: null, flight: null, landed: 0, emote: null });
      return false;
    },
    /** Of the floor below the feet, also during a jump. */
    ground: (): number => floor,
    /** `keys` is the speed that the keys ask for. They win over a clicked point. */
    tick: (passed: number, keys: Vector3, { solids, heightAt }: Ground): void => {
      way.copy(keys);
      if (way.length() > 0.2) {
        // Whoever walks on has said enough.
        [goal, emote, aim] = [null, null, null];
        standUp();
      } else towardsGoal();
      isPushing = false;
      if (seat) return sit(passed, seat);
      const wanted = way.length() * passed;
      const steps = Math.max(Math.ceil(wanted / STEP), 1);
      before.copy(at);
      for (let i = 0; i < steps; i++) {
        at.addScaledVector(way, passed / steps);
        pushOut(at, solids, BODY, feet());
      }
      at.x = Math.min(Math.max(at.x, -EDGE), EDGE);
      at.z = Math.min(Math.max(at.z, -EDGE), EDGE);
      floor += (heightAt(at.x, at.z, floor) - floor) * ease(16, passed);
      const below = floor + supportAt(at, solids, feet());
      if (below < ground - EDGE_OF || air > 0) {
        // Off an edge, or over something during a jump: the feet stay where they are, and fall.
        air = Math.max(ground + air - below, 0);
        ground = below;
      } else ground += (below - ground) * ease(20, passed);
      if (air > 0 || rise > 0) {
        rise -= (rise > 0 ? GRAVITY : FALL) * passed;
        air = Math.max(air + rise * passed, 0);
        if (air === 0) [rise, landed] = [0, 1];
      }
      landed = Math.max(landed - passed / 0.24, 0);
      at.y = ground + air;
      const gone = Math.hypot(at.x - before.x, at.z - before.z);
      stuck = goal && gone < wanted * 0.25 ? stuck + passed : 0;
      if (stuck > GIVE_UP) goal = null;
      isPushing = !goal && wanted > 0.5 * passed && gone < wanted * 0.86;
      let turned = 0;
      if (wanted > 0.2 * passed) {
        turned = nearest(Math.atan2(way.x, way.z) - visitor.root.rotation.y) * ease(9, passed);
        visitor.root.rotation.y += turned;
      }
      if (aim !== null) {
        const left = nearest(aim - visitor.root.rotation.y);
        visitor.root.rotation.y += left * ease(9, passed);
        if (Math.abs(left) < 0.02) aim = null;
      }
      if (emote) emote.since += passed;
      if (emote && emote.since > MOVES[emote.name].seconds) emote = null;
      const speed = passed ? Math.min(gone, wanted) / passed : 0;
      pace = speed;
      const turning = passed ? turned / passed : 0;
      visitor.tick(passed, {
        speed,
        turning,
        seat: null,
        flight: air > 0.02 ? rise / LEAP : null,
        landed,
        emote,
      });
    },
  };
}
