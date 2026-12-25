// Brings the visitor into the right place to talk to the agent that is selected, finds the screen on
// which they read, and tells the page about both.
import { Quaternion, Vector3 } from 'three';

import type { Nav } from '../data/nav.ts';
import type { Building } from './building.ts';
import type { Screen } from './closeup.ts';
import { MONITOR } from './furniture/desks.ts';
import { besideOf, isAtDesk, type Manner, mannerOf } from './manner.ts';
import type { createView } from './view.ts';
import type { createWalk } from './walk.ts';

/** So far the camera goes to the side, to see what is in the hands. */
const ASIDE = 0.75;
/** From the feet of a robot to its mouth, for the bubble. */
const MOUTH = 1.75;
/** Computers look at those who work behind them, away from the street. */
const TO_BACK = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);

export function createTalk(
  canvas: HTMLCanvasElement,
  walk: ReturnType<typeof createWalk>,
  building: Building,
  view: ReturnType<typeof createView>,
  { nav, onManner }: { nav: Nav; onManner: (manner: Manner | null, isOnScreen: boolean) => void },
) {
  let manner: Manner | null = null;
  let who: string | null = null;
  /** What to look at after the last step, and the way there. The first point is the next one. */
  let goal: Vector3 | null = null;
  let way: Vector3[] = [];
  /** What the camera goes up to. */
  let screen: Screen | null = null;
  let monitor: Screen | null = null;
  /** The visitor went on, and does not want to be held at the screen. */
  let isAway = false;
  const point = new Vector3();
  onManner(null, false);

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
    if (manner === 'computer') {
      const at = goal.clone().add(new Vector3(0, MONITOR.y, MONITOR.z));
      monitor = { at, turn: TO_BACK, wide: MONITOR.wide, high: MONITOR.high };
    }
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
    [goal, monitor, isAway] = [null, null, false];
    if ((manner === 'lean' || manner === 'computer') && robot) goTo(robot);
    // In their own eyes nothing would be seen of it.
    else if (manner && !view.hidesBody()) view.turnTo(walk.root.rotation.y + Math.PI + ASIDE);
  };

  const mannerNow = (selected: string | null, robot: Vector3 | null): Manner | null => {
    if (!selected || !walk.isOn()) return null;
    // Going round a desk is no reason to take out the phone.
    if (goal !== null && selected === who) return manner;
    const isHere = robot && building.hasVisitor() && Math.abs(robot.y - walk.at.y) < 1.5;
    const away = isHere ? Math.hypot(robot.x - walk.at.x, robot.z - walk.at.z) : Infinity;
    const { x, z } = building.root.position;
    const hasDesk = robot !== null && isAtDesk({ x: robot.x - x, z: robot.z - z });
    return mannerOf({ isSitting: walk.isSitting(), away, hasDesk }, manner);
  };

  return {
    /** The words cover one side of the picture, and are neither in a bubble nor on a screen. */
    isAside: (): boolean =>
      manner === null || (!screen && manner !== 'lean' && manner !== 'computer'),
    screen: (): Screen | null => screen,
    /** Away from the screen, and back to the world around it. False when there is none. */
    stepBack: (): boolean => {
      if (!screen) return false;
      isAway = true;
      return true;
    },
    tick: (selected: string | null): void => {
      const robot = selected && walk.isOn() ? building.whereIs(selected) : null;
      const next = mannerNow(selected, robot);
      const isNew = next !== manner;
      if (isNew || selected !== who) {
        [manner, who] = [next, selected];
        walk.hold(manner);
        begin(robot);
      }
      goOn();
      if (goal === null && walk.speed() > 0.6) isAway = true;
      const wasOn = screen !== null;
      const wish = manner === 'computer' ? (goal ? null : monitor) : walk.screen();
      screen = wish && !isAway && view.isOnFoot() && view.canRead(wish) ? wish : null;
      if (isNew || wasOn !== (screen !== null)) onManner(manner, screen !== null);
      if (screen || !robot || (manner !== 'lean' && manner !== 'computer')) return;
      point.set(robot.x, robot.y + MOUTH, robot.z).project(view.camera);
      if (point.z > 1) return;
      const { clientWidth: wide, clientHeight: high } = canvas;
      nav.onTalk?.(((point.x + 1) / 2) * wide, ((1 - point.y) / 2) * high);
    },
  };
}
