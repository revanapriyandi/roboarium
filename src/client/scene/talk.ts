// Brings the visitor into the right place to talk to the agent that is selected, and tells the page
// how they do it.
import { Vector3 } from 'three';

import type { Nav } from '../data/nav.ts';
import type { Building } from './building.ts';
import { besideOf, type Manner, mannerOf } from './manner.ts';
import type { createView } from './view.ts';
import type { createWalk } from './walk.ts';

/** So far the camera goes to the side, to see what is in the hands. */
const ASIDE = 0.75;
/** From the feet of a robot to its mouth, for the bubble. */
const MOUTH = 1.75;

export function createTalk(
  canvas: HTMLCanvasElement,
  walk: ReturnType<typeof createWalk>,
  building: Building,
  view: ReturnType<typeof createView>,
  { nav, onManner }: { nav: Nav; onManner: (manner: Manner | null) => void },
) {
  let manner: Manner | null = null;
  let who: string | null = null;
  /** What to look at after the last step, and the way there. The first point is the next one. */
  let goal: Vector3 | null = null;
  let way: Vector3[] = [];
  const point = new Vector3();
  onManner(null);

  const lookAt = (at: Vector3, from: { x: number; z: number }): void =>
    view.turnTo(Math.atan2(at.x - from.x, at.z - from.z) + Math.PI);

  /** Next to the robot, on the side from which the visitor came. */
  const goTo = (robot: Vector3): void => {
    const { x, z } = building.root.position;
    const beside = besideOf(
      { x: robot.x - x, z: robot.z - z },
      { x: walk.at.x - x, z: walk.at.z - z },
    );
    const inWorld = (one: { x: number; z: number }): Vector3 =>
      new Vector3(one.x + x, robot.y, one.z + z);
    [goal, way] = [inWorld(beside.screen), beside.way.map(inWorld)];
    if (way[0]) walk.goTo(way[0]);
    lookAt(goal, way.at(-1) ?? walk.at);
  };

  /** From point to point. Whoever takes over with the keys, or gets stuck, stays where they are. */
  const goOn = (): void => {
    if (!goal || walk.isGoing()) return;
    const isThere = !way[0] || Math.hypot(way[0].x - walk.at.x, way[0].z - walk.at.z) < 0.4;
    way = isThere ? way.slice(1) : [];
    if (way[0]) return walk.goTo(way[0]);
    if (walk.speed() < 0.5 || isThere) {
      walk.faceTo(goal);
      lookAt(goal, walk.at);
    }
    goal = null;
  };

  const begin = (robot: Vector3 | null): void => {
    goal = null;
    if (manner === 'lean' && robot) goTo(robot);
    // In their own eyes nothing would be seen of it.
    else if (manner && !view.hidesBody()) view.turnTo(walk.root.rotation.y + Math.PI + ASIDE);
  };

  return {
    /** The words are in a bubble next to the robot, and nothing covers one side of the picture. */
    isBubble: (): boolean => manner === 'lean',
    tick: (selected: string | null): void => {
      const robot = selected && walk.isOn() ? building.whereIs(selected) : null;
      const isHere = robot && building.hasVisitor() && Math.abs(robot.y - walk.at.y) < 1.5;
      // Going round a desk is no reason to take out the phone.
      const isOnTheWay = goal !== null && selected === who;
      const away = isOnTheWay
        ? 0
        : isHere
          ? Math.hypot(robot.x - walk.at.x, robot.z - walk.at.z)
          : Infinity;
      const next =
        selected && walk.isOn() ? mannerOf({ isSitting: walk.isSitting(), away }, manner) : null;
      if (next !== manner || selected !== who) {
        const isNew = next !== manner;
        [manner, who] = [next, selected];
        walk.hold(manner);
        if (isNew) onManner(manner);
        begin(robot);
      }
      goOn();
      if (manner !== 'lean' || !robot) return;
      point.set(robot.x, robot.y + MOUTH, robot.z).project(view.camera);
      if (point.z > 1) return;
      const { clientWidth: wide, clientHeight: high } = canvas;
      nav.onTalk?.(((point.x + 1) / 2) * wide, ((1 - point.y) / 2) * high);
    },
  };
}
