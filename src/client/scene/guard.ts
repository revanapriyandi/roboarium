// The guard of a building: goes up and down in front of it, and checks who wants to go in.
import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, type Quaternion, Vector3 } from 'three';

import type { Emotion } from './face.ts';
import { createGate } from './gate.ts';
import { GATE, RAMP, rampHeight } from './house.ts';
import { ease } from './kit.ts';
import { GUARD } from './looks.ts';
import type { Palette } from './palette.ts';
import { nearest } from './places.ts';
import type { Mood } from './poses.ts';
import { createPost, type Duty } from './post.ts';
import { createRobot } from './robot.ts';
import { type Card, createScan } from './scan.ts';
import { LEVEL } from './world/lots.ts';

/** From where to where the guard goes, and where it stands to check somebody. */
const BEAT = { from: -7, to: 8, z: 9.4 };
const DOOR = new Vector3(GATE.x + 2.3, LEVEL, GATE.z + 1.2);
/** Right in the way, until the card was checked. */
const BLOCK = new Vector3(GATE.x, LEVEL, GATE.z + 0.75);
/** In the middle of the door. */
const GAP = new Vector3(GATE.x, LEVEL, GATE.z);
/** An angry guard comes between the visitor and the door, and closer than there is room for. */
const DRIVE = { near: 0.6, far: 3.4 };
const PACE = { walk: 1.1, hurry: 4.6 }; // metres per second
const REST = 4; // seconds at both ends

const ACTS: Record<Duty, [Mood, Emotion]> = {
  patrol: ['checking', 'calm'],
  demand: ['stopping', 'focused'],
  scan: ['scanning', 'focused'],
  welcome: ['saluting', 'confident'],
  refuse: ['refusing', 'annoyed'],
  angry: ['raging', 'furious'],
};

export interface Watch {
  time: number;
  passed: number;
  /** The visitor on foot, measured from the middle of the building. */
  visitor: Vector3 | null;
  isInside: boolean;
  isNoticed: boolean;
  /** Somebody knocks from another place, and the owner has not answered yet. */
  isKnocking: boolean;
  /** The visitor walks against something. */
  isPushing: boolean;
  view: Quaternion;
}

export function createGuard(palette: Palette, isCalm: boolean, hasAccess: boolean) {
  const [post, gate, scan] = [createPost(), createGate(palette), createScan(palette)];
  const robot = createRobot(GUARD, hasAccess ? 0 : 3);
  const body = new Group();
  const target = new Mesh(
    new CylinderGeometry(0.7, 0.7, 2.5, 10).translate(0, 1.2, 0),
    new MeshBasicMaterial({ visible: false }),
  );
  // For the pointer: whose building it is that this one guards.
  target.userData.guard = hasAccess ? 'home' : 'other';
  body.add(robot.root, target);
  body.position.set(BEAT.from, LEVEL, BEAT.z);
  const root = new Group();
  root.add(gate.root, body, scan.root);
  const [goal, way] = [new Vector3(), new Vector3()];
  let isGoingRight = true;
  let rested = 0;

  /** Gives the speed. */
  const move = (passed: number, duty: Duty, visitor: Vector3 | null): number => {
    const { position: at } = body;
    if (duty === 'patrol') goal.set(isGoingRight ? BEAT.to : BEAT.from, 0, BEAT.z);
    else if (duty === 'angry' && visitor) {
      way.subVectors(visitor, GAP).setY(0);
      way.setLength(Math.min(Math.max(way.length() - DRIVE.near, 0.75), DRIVE.far));
      goal.addVectors(GAP, way);
      goal.z = Math.max(goal.z, BLOCK.z);
    } else goal.copy(duty === 'welcome' ? DOOR : BLOCK);
    way.subVectors(goal, at).setY(0);
    const left = way.length();
    if (isCalm) {
      if (duty !== 'patrol') at.copy(goal);
      return 0;
    }
    if (left < 0.1) {
      rested += passed;
      if (duty === 'patrol' && rested > REST) [isGoingRight, rested] = [!isGoingRight, 0];
      return 0;
    }
    const speed = Math.min(duty === 'patrol' ? PACE.walk : PACE.hurry, left * 4 + 0.2);
    at.addScaledVector(way.normalize(), Math.min(speed * passed, left));
    const isOnRamp = Math.abs(at.x - GATE.x) < RAMP.half;
    at.y += ((isOnRamp ? rampHeight(at.z) : LEVEL) - at.y) * ease(12, passed);
    return speed;
  };

  const isAtDoor = (): boolean =>
    Math.hypot(body.position.x - BLOCK.x, body.position.z - BLOCK.z) < 0.4;

  return {
    root,
    target,
    duty: post.duty,
    asks: post.asks,
    /** The visitor shows the card. False when nobody asks for it. */
    present: (): boolean => post.present(),
    /** Where it stands, so that nobody walks through it. */
    at: body.position,
    isOpen: gate.isOpen,
    tick: (watch: Watch, about: Card): void => {
      const { time, passed, visitor, isInside, isNoticed, isKnocking, isPushing, view } = watch;
      const distance = visitor
        ? Math.hypot(visitor.x - GATE.x, visitor.z - GATE.z)
        : isKnocking
          ? 0
          : Infinity;
      const duty = post.tick(passed, {
        distance,
        isInside,
        isAtDoor: isAtDoor(),
        hasAccess,
        isPushing,
      });
      const speed = move(passed, duty, visitor);
      const isMoving = speed > 0.3;
      if (visitor && !isMoving) way.subVectors(visitor, body.position);
      else if (!isMoving) way.set(isKnocking ? 0.3 : 0, 0, 1);
      const turn = nearest(Math.atan2(way.x, way.z) - body.rotation.y);
      body.rotation.y += turn * ease(isMoving ? 7 : 5, passed);
      const [mood, emotion] = ACTS[duty];
      robot.tick(isCalm ? 0 : time, passed, {
        mood:
          isMoving && duty !== 'angry'
            ? 'rolling'
            : isNoticed && duty === 'patrol'
              ? 'saluting'
              : mood,
        emotion,
        speed,
        isNoticed,
      });
      const card =
        duty === 'demand' || duty === 'angry' ? body.position : isInside ? null : visitor;
      gate.tick(isCalm ? 0 : time, isCalm ? 1 : passed, duty);
      scan.tick(isCalm ? 0 : time, passed, duty, card, about, view);
    },
  };
}

export type Guard = ReturnType<typeof createGuard>;
