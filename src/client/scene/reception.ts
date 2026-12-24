// The robot behind the desk in the lobby. It greets whoever comes in, and knows every floor.
import { Group, type Vector3 } from 'three';

import { ease } from './kit.ts';
import type { Look } from './looks.ts';
import { nearest } from './places.ts';
import { createRobot } from './robot.ts';

const HOST: Look = {
  shell: '#fdf1e4',
  accent: '#1f9d86',
  head: 'round',
  eyes: 'pills',
  top: 'headset',
};
export const DESK = { x: 1.7, z: -4.05 };
/** From here somebody at the desk can ask, and from there it looks up. */
const [ASK, GREET] = [2.6, 7.5];
const HELLO = 2.6; // seconds of waving

export function createReception(isCalm: boolean) {
  const robot = createRobot(HOST, 1.3);
  const root = new Group();
  root.add(robot.root);
  root.position.set(DESK.x, 0, DESK.z);
  let greeted = 0;

  const awayFrom = (visitor: Vector3 | null): number =>
    visitor ? Math.hypot(visitor.x - DESK.x, visitor.z - DESK.z) : Infinity;

  return {
    root,
    /** `visitor` is measured from the middle of the building. */
    isAsked: (visitor: Vector3 | null): boolean => awayFrom(visitor) < ASK,
    tick: (time: number, passed: number, visitor: Vector3 | null): void => {
      const isNear = awayFrom(visitor) < GREET;
      greeted = isNear ? greeted + passed : 0;
      const wish = visitor && isNear ? Math.atan2(visitor.x - DESK.x, visitor.z - DESK.z) : 0;
      root.rotation.y += nearest(wish - root.rotation.y) * ease(5, passed);
      const isWaving = isNear && greeted < HELLO;
      robot.tick(isCalm ? 0 : time, passed, {
        mood: isWaving ? 'waving' : isNear ? 'resting' : 'typing',
        emotion: isNear ? 'confident' : 'calm',
        speed: 0,
        isNoticed: isNear,
      });
    },
  };
}
