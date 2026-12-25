// The mode in which the visitor walks through the world: where to begin, and whom to talk to.
import { type Mesh, Vector3 } from 'three';

import type { Emote } from '../../shared/city.ts';
import type { Building } from './building.ts';
import { heightOf, levelOf, LIFT } from './house.ts';
import { LIFT_PAD, MEETING_PAD, START } from './markers.ts';
import type { createNeighbours } from './neighbours.ts';
import { MEETING } from './plans.ts';
import type { Look } from './shown.ts';
import { type Seat, seatNear, seatsOf } from './seats.ts';
import { type StationName, stationNear } from './stations.ts';
import { isOnStairs } from './stairwell.ts';
import { createWalker } from './walker.ts';
import { HOME } from './world/lots.ts';
import { heightAt, type Place, solidsOf, type Solids } from './world/solids.ts';

/** In front of the lift, and a few steps further into the room. */
const [OUT, ON] = [LIFT.x + 2.25, LIFT.x + 4.6];
const SPEED = 5; // of the lift, in metres per second
const DOORS = 0.85; // seconds to open or close

interface InTheWay {
  cars: Solids['boxes'];
  people: Solids['circles'];
}

interface Trip {
  to: number;
  phase: 'enter' | 'close' | 'go' | 'leave';
  since: number;
}
/** Close enough to talk to a robot. */
const REACH = 2.6;
const ROBOT = 0.45;

export function createWalk(
  isCalm: boolean,
  building: Building,
  neighbours: ReturnType<typeof createNeighbours>,
  onNear: (agentId: string | null) => void,
  /** In the cabin, looking at its doors. */
  onCabin: () => void,
  onStep: (loud: number) => void,
) {
  const walker = createWalker(isCalm, onStep);
  const { at } = walker;
  const spot = new Vector3();
  let land: Solids = { boxes: [], circles: [] };
  let known = '';
  let level = 0;
  let ride: Trip | null = null;
  let isOn = false;
  let near: string | null = null;
  /** The robots of this floor, for whoever looks for a free seat. */
  let around: [x: number, z: number, radius: number][] = [];
  walker.root.visible = false;
  // The scene is made anew with every change of the light, and nobody is near yet.
  onNear(null);

  const meet = (id: string | null): void => {
    if (id !== near) onNear(id);
    near = id;
  };

  const placeNow = (): Place => ({
    level,
    hasWing: building.hasWing(),
    highest: building.highest(),
    isGateOpen: building.guard.isOpen(),
    pile: building.floor()?.pile() ?? 0,
    neighbours: neighbours.count(),
  });

  /** In through the doors, up or down behind them, and out again. */
  const travel = (passed: number, trip: Trip): void => {
    trip.since += passed;
    if (trip.phase === 'enter') {
      const isThere = walker.glide(passed, HOME[0] + LIFT.x, HOME[1] + LIFT.z);
      if (!isThere) return;
      [trip.phase, trip.since] = ['close', 0];
      onCabin();
    } else if (trip.phase === 'close') {
      walker.rest(passed, Math.PI / 2);
      if (trip.since > DOORS) trip.phase = 'go';
    } else if (trip.phase === 'go') {
      const left = heightOf(trip.to) - at.y;
      // Softly at both ends.
      const speed = Math.min(SPEED, 0.6 + Math.abs(left) * 1.6, 0.6 + trip.since * 3);
      at.y += Math.sign(left) * Math.min(Math.abs(left), isCalm ? Infinity : speed * passed);
      walker.rest(passed, Math.PI / 2);
      if (Math.abs(heightOf(trip.to) - at.y) > 0.01) return;
      level = trip.to;
      [trip.phase, trip.since] = ['leave', 0];
    } else if (trip.since < DOORS) walker.rest(passed, Math.PI / 2);
    else if (walker.glide(passed, HOME[0] + OUT, HOME[1] + LIFT.z)) {
      ride = null;
      walker.goTo(spot.set(HOME[0] + ON, 0, HOME[1] + LIFT.z));
    }
  };

  /** Robots and guards. Nobody walks through them either. */
  const others = (): Solids['circles'] => {
    let [closest, distance]: [string | null, number] = [null, REACH];
    const isHere = building.openLevel() === level;
    const robots = ((isHere && building.floor()?.robots()) || []).map((target: Mesh) => {
      target.getWorldPosition(spot);
      const away = Math.hypot(spot.x - at.x, spot.z - at.z);
      if (away < distance) [closest, distance] = [String(target.userData.id), away];
      return [spot.x, spot.z, ROBOT] as [number, number, number];
    });
    meet(closest);
    around = robots;
    if (level) return robots;
    const guards = [
      { at: building.guard.at, home: building.root.position },
      ...neighbours.guards(),
    ];
    for (const { at: one, home } of guards) robots.push([one.x + home.x, one.z + home.z, ROBOT]);
    return robots;
  };

  /** The doors of the lift are open: for somebody in front of it, or on the way through. */
  const isLiftOpen = (): boolean => {
    if (ride) return ride.phase === 'enter' || ride.phase === 'leave';
    return Math.hypot(at.x - HOME[0] - LIFT_PAD.x, at.z - HOME[1] - LIFT_PAD.z) < 1.3;
  };

  return {
    root: walker.root,
    /** Nobody sees their own body with their own eyes. */
    hide: (isHidden: boolean): void => {
      walker.root.visible = isOn && !isHidden;
    },
    isOn: (): boolean => isOn,
    near: (): string | null => near,
    at,
    level: (): number => level,
    /** At the door of the meeting room, or in it. */
    isAtMeeting: (): boolean => {
      if (!isOn || level || ride !== null || !building.hasVisitor()) return false;
      const [x, z] = [at.x - HOME[0], at.z - HOME[1]];
      const isIn = x > MEETING.left && x < MEETING.right && z < MEETING.front;
      return isIn || Math.hypot(x - MEETING_PAD.x, z - MEETING_PAD.z) < 1.1;
    },
    /** Takes the chair at the head of the table, from wherever the visitor is. */
    joinMeeting: (): void => {
      const { seat } = MEETING;
      [level, ride] = [0, null];
      walker.put(HOME[0] + seat.x, HOME[1] + seat.z, seat.turn, 0);
      walker.sitOn({ ...seat, x: HOME[0] + seat.x, z: HOME[1] + seat.z });
    },
    isAtLift: (): boolean =>
      isOn &&
      ride === null &&
      building.hasVisitor() &&
      Math.hypot(at.x - HOME[0] - LIFT_PAD.x, at.z - HOME[1] - LIFT_PAD.z) < 1,
    /** Behind closed doors. */
    isRiding: (): boolean => ride !== null && ride.phase !== 'enter' && ride.phase !== 'leave',
    switchTo: (on: boolean): void => {
      isOn = on;
      walker.root.visible = on;
      if (!on) meet(null);
    },
    /** Goes on where somebody stood before. */
    put: ({ x, y, z }: Vector3, turn: number): void => {
      level = levelOf(y);
      walker.put(x, z, turn, y);
    },
    startOutside: (): void => {
      [level, ride] = [0, null];
      walker.put(HOME[0] + START.x, HOME[1] + START.z, Math.PI);
    },
    jump: (): void => {
      if (ride === null) walker.jump();
    },
    isSitting: walker.isSitting,
    isGoing: walker.isGoing,
    goTo: walker.goTo,
    hold: walker.hold,
    wear: walker.wear,
    screen: walker.screen,
    play: (name: Emote): void => {
      if (isOn && ride === null && !walker.isSitting()) walker.play(name);
    },
    emote: walker.emote,
    faceTo: walker.faceTo,
    speed: walker.speed,
    /** What the building has to know in every picture. */
    now: (isOnFoot: boolean): NonNullable<Look['walker']> => {
      const isRiding = ride !== null && ride.phase !== 'enter' && ride.phase !== 'leave';
      return {
        at,
        level: isRiding ? levelOf(at.y) : level,
        isRiding,
        isLiftOpen: isLiftOpen(),
        isOnFoot,
        isPushing: walker.isPushing(),
      };
    },
    /** A free seat within reach. */
    seat: (): Seat | null => {
      if (!isOn || ride !== null || walker.isSitting() || !building.hasVisitor()) return null;
      const spot = { x: at.x - HOME[0], z: at.z - HOME[1] };
      return seatNear(seatsOf(level, building.hasWing()), spot, around);
    },
    sitOn: walker.sitOn,
    /** Takes the lift. Whoever is far away from it is brought there first. */
    rideTo: (to: number): void => {
      if (to === level || ride !== null) return;
      walker.standUp();
      const isFar = Math.hypot(at.x - HOME[0] - LIFT_PAD.x, at.z - HOME[1] - LIFT_PAD.z) > 2;
      if (isFar)
        walker.put(HOME[0] + LIFT_PAD.x, HOME[1] + LIFT_PAD.z, -Math.PI / 2, heightOf(level));
      meet(null);
      ride = { to, phase: 'enter', since: 0 };
    },
    /** The floor below the feet moved, because another one was added or taken away. */
    shift: (levels: number): void => {
      level += levels;
      at.y += heightOf(levels);
    },
    station: (): StationName | null =>
      isOn && ride === null && level && building.hasVisitor()
        ? stationNear({ x: at.x - HOME[0], z: at.z - HOME[1] })
        : null,
    /** `people` are others on the street. */
    tick: (passed: number, keys: Vector3, { cars, people }: InTheWay): void => {
      if (!isOn) return;
      if (ride !== null) return travel(passed, ride);
      const place = placeNow();
      // Hundreds of things, which only change with the place.
      const key = JSON.stringify(place);
      if (key !== known) [land, known] = [solidsOf(place), key];
      walker.tick(passed, keys, {
        solids: {
          boxes: level ? land.boxes : [...land.boxes, ...cars],
          circles: [...land.circles, ...others(), ...(level ? [] : people)],
        },
        heightAt: (x, z, now) => heightAt(x, z, place, now),
      });
      // Half way up the stairs begins the next floor.
      if (isOnStairs(at.x - HOME[0], at.z - HOME[1])) level = levelOf(walker.ground());
    },
  };
}
