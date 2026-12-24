// The robots of the room: who is there, where they go, and how they feel.
import {
  type CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Quaternion,
  Vector3,
} from 'three';

import type { Agent, Alert } from '../../shared/types.ts';
import { clean } from './clean.ts';
import { type Feeling, feelingOf, withoutDesk } from './feel.ts';
import { SEATS } from './floors.ts';
import type { Occupant } from './furniture/desks.ts';
import { ease } from './kit.ts';
import { lookOf } from './looks.ts';
import type { Palette } from './palette.ts';
import { DESKS, DOOR, nearest, type PlaceName, PLACES, routeOf, type Spot } from './places.ts';
import { createRing, type Ring } from './ring.ts';
import { createRobot, type Robot } from './robot.ts';
import { createSign, type Sign } from './sign.ts';

const SPEED = 4.2; // metres per second
/** Agents change their work every few seconds. Only what lasts is worth the way. */
const PATIENCE = 1.1;

export interface Member {
  id: string;
  name: string;
  root: Group;
  robot: Robot;
  ring: Ring;
  sign: Sign;
  /** What the mouse can hit: larger than the robot, so that it is easy. */
  target: Mesh;
  feeling: Feeling;
  place: PlaceName;
  spot: Spot;
  slot: number;
  wish: { place: PlaceName; since: number };
  walk: { curve: CatmullRomCurve3; length: number; gone: number } | null;
  size: number;
  isLeaving: boolean;
}

const HIT = new CylinderGeometry(0.62, 0.62, 2.4, 10);
const UNSEEN = new MeshBasicMaterial({ visible: false });

export function createCrew(scene: Group, palette: Palette, isCalm: boolean) {
  const members = new Map<string, Member>();
  let time = 0;
  const ahead = new Vector3();

  /** Whose desk is which. It stays theirs while they rest, until somebody else needs one. */
  const desks: (string | null)[] = DESKS.map(() => null);
  const hasDesk = (id: string, isChief: boolean): boolean => {
    const known = desks.indexOf(id);
    if (known >= 0 && known >= SEATS === isChief) return true;
    const office = isChief ? desks.indexOf(null, SEATS) : -1;
    if (known >= 0 && isChief && office < 0) return true;
    if (known >= 0) desks[known] = null;
    const hall = desks.slice(0, SEATS);
    let free = office >= 0 ? office : hall.indexOf(null);
    if (free < 0) free = hall.findIndex((one) => members.get(one!)?.feeling.place === 'rest');
    if (free < 0) return false;
    desks[free] = id;
    return true;
  };

  const freeSpot = (place: PlaceName, id: string): { spot: Spot; slot: number } => {
    if (place === 'desk') {
      const slot = desks.indexOf(id);
      return { spot: PLACES.desk[slot]!, slot };
    }
    const taken = [...members.values()].filter((one) => one.place === place && one.id !== id);
    let slot = 0;
    while (taken.some((one) => one.slot === slot)) slot += 1;
    const list = PLACES[place];
    const spot = list[slot];
    if (spot) return { spot, slot };
    // More robots than places: they stand between the others, a little further back.
    const near = list[slot % list.length]!;
    return { spot: { ...near, x: near.x + 0.7, z: near.z + 0.75 }, slot };
  };

  const send = (one: Member, place: PlaceName): void => {
    const { spot, slot } = freeSpot(place, one.id);
    const from = one.walk ? { ...one.root.position, turn: 0, via: [] } : one.spot;
    [one.place, one.slot, one.spot] = [place, slot, spot];
    if (isCalm) {
      one.root.position.set(spot.x, 0, spot.z);
      return;
    }
    const curve = routeOf(from, spot);
    one.walk = { curve, length: curve.getLength(), gone: 0 };
  };

  const enter = (agent: Agent, feeling: Feeling, isFirst: boolean): void => {
    const robot = createRobot(lookOf(agent.id, !agent.parentId), members.size * 1.7);
    const root = new Group();
    const target = new Mesh(HIT, UNSEEN);
    target.position.y = 1.2;
    target.userData.id = agent.id;
    const ring = createRing();
    const sign = createSign(palette);
    root.add(robot.root, target, ring.mesh, sign.mesh);
    const { place } = feeling;
    const { spot, slot } = freeSpot(place, agent.id);
    const one: Member = {
      id: agent.id,
      name: agent.name,
      root,
      robot,
      ring,
      sign,
      target,
      feeling,
      place,
      spot,
      slot,
      wish: { place, since: 0 },
      walk: null,
      size: 0,
      isLeaving: false,
    };
    members.set(agent.id, one);
    scene.add(root);
    const start = isFirst || isCalm ? spot : DOOR;
    root.position.set(start.x, 0, start.z);
    root.rotation.y = start.turn;
    if (start === DOOR) {
      one.spot = DOOR;
      send(one, place);
    }
  };

  const remove = (one: Member): void => {
    scene.remove(one.root);
    clean(one.robot.root);
    clean(one.ring.mesh);
    clean(one.sign.mesh);
    members.delete(one.id);
    const desk = desks.indexOf(one.id);
    if (desk >= 0) desks[desk] = null;
  };

  const move = (one: Member, passed: number): number => {
    const { walk, root, spot } = one;
    if (!walk) {
      root.rotation.y += nearest(spot.turn - root.rotation.y) * ease(6, passed);
      return 0;
    }
    // Slow at both ends, like everything that has weight.
    const left = walk.length - walk.gone;
    const speed = SPEED * Math.min(1, 0.25 + walk.gone * 0.9, 0.2 + left * 0.8);
    walk.gone = Math.min(walk.gone + speed * passed, walk.length);
    const way = walk.gone / walk.length;
    walk.curve.getPointAt(way, root.position);
    walk.curve.getTangentAt(Math.min(way, 0.999), ahead);
    root.rotation.y += nearest(Math.atan2(ahead.x, ahead.z) - root.rotation.y) * ease(10, passed);
    if (way >= 1) {
      one.walk = null;
      if (one.isLeaving) remove(one);
    }
    return speed;
  };

  return {
    members: () => [...members.values()],
    get: (id: string) => members.get(id),

    /** `chiefs` work in offices of their own, and also rest there. */
    show: (agents: Agent[], alerts: Alert[], chiefs: Set<string>, now: number): void => {
      const isFirst = members.size === 0;
      for (const agent of agents) {
        const isChief = chiefs.has(agent.id);
        const usual = feelingOf(agent, alerts, now);
        const wanted: Feeling =
          isChief && usual.place === 'rest' ? { ...usual, place: 'desk' } : usual;
        const isSeated = wanted.place !== 'desk' || hasDesk(agent.id, isChief);
        const feeling = isSeated ? wanted : withoutDesk(wanted);
        const known = members.get(agent.id);
        if (!known) enter(agent, feeling, isFirst);
        const one = known ?? members.get(agent.id)!;
        [one.feeling, one.name] = [feeling, agent.name];
        one.ring.show(agent.todos.done, agent.todos.total);
        one.sign.show(feeling);
        if (one.wish.place !== feeling.place) one.wish = { place: feeling.place, since: time };
      }
      for (const one of members.values()) {
        if (one.isLeaving || agents.some(({ id }) => id === one.id)) continue;
        one.isLeaving = true;
        if (isCalm) remove(one);
        else {
          const curve = routeOf(one.spot, DOOR);
          one.walk = { curve, length: curve.getLength(), gone: 0 };
        }
      }
    },

    /** The people of all desks, in the order of the desks. */
    occupants: (): (Occupant | null)[] =>
      desks.map((id) => {
        const one = id ? members.get(id) : null;
        if (!one) return null;
        const isThere = one.place === 'desk' && !one.walk;
        const { kind } = one.feeling;
        return { name: one.name, kind: isThere && kind !== 'rest' ? kind : null };
      }),

    tick: (passed: number, noticed: string | null, view: Quaternion): void => {
      time += passed;
      for (const one of [...members.values()]) {
        const { wish, place } = one;
        const isUrgent = wish.place === 'front';
        const isNewDesk = place === 'desk' && !one.walk && desks[one.slot] !== one.id;
        const isDue = wish.place !== place && (isUrgent || time - wish.since > PATIENCE);
        if (!one.isLeaving && (isDue || (isNewDesk && wish.place === 'desk'))) {
          send(one, wish.place);
        }
        const speed = move(one, passed);
        one.size += (1 - one.size) * ease(6, passed);
        one.root.scale.setScalar(one.size);
        one.robot.tick(isCalm ? 0 : time, passed, {
          mood: one.walk ? 'rolling' : one.feeling.mood,
          emotion: one.feeling.emotion,
          speed,
          isNoticed: noticed === one.id,
        });
        // Whoever rests sits on a pouf.
        const isSitting = one.place === 'rest' && !one.walk;
        if (isSitting) one.robot.root.position.y += 0.06;
        one.ring.tick(passed, noticed === one.id);
        one.sign.tick(isCalm ? 0 : time, view);
      }
    },
  };
}
