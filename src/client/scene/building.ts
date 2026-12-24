// Your building: a lobby, a floor for every project above it, a lift, and a guard at the door.
// One floor is open at a time, namely the one that you look at or stand on.
import { Box3, Group, type Ray, Vector3 } from 'three';

import { createFloor, createDeck, type Floor } from './floor.ts';
import type { FloorPlan } from './floors.ts';
import { createGuard } from './guard.ts';
import type { Walls } from './eyes.ts';
import { heightOf, levelAt, middleOf, rightOf, STOREY, wideOf } from './house.ts';
import { ease } from './kit.ts';
import { createLift, slide } from './lift.ts';
import { moodOf } from './nameplate.ts';
import { createLobby } from './lobby.ts';
import { numberOf } from './looks.ts';
import { createMeeting } from './meeting.ts';
import { NOTHING } from './nothing.ts';
import type { Palette } from './palette.ts';
import { createReception } from './reception.ts';
import type { Look, Shown } from './shown.ts';
import { createRoof } from './roof.ts';
import { createShell } from './shell.ts';
import { createStairs } from './stairs.ts';
import { isOnStairs } from './stairwell.ts';
import { wallsAround } from './walls.ts';
import { HALL, HOME } from './world/lots.ts';

/** Before the first agent arrives, one floor stands open and empty. */
const NOBODY: FloorPlan = { key: '', path: '', name: '', part: 1, agentIds: [] };
/** Open again a little sooner than closed, so that it never flutters at the border. */
const [OPEN, CLOSED] = [1.45, 1.6];
const DOORS = 0.7; // seconds for the doors of the lift

export function createBuilding(palette: Palette, isCalm: boolean) {
  const root = new Group();
  root.position.set(HOME[0], 0, HOME[1]);
  const shell = createShell(palette);
  const [lift, guard] = [createLift(palette), createGuard(palette, isCalm, true)];
  const [lobby, roof] = [createLobby(palette), createRoof(palette)];
  const [stairs, reception] = [createStairs(palette), createReception(isCalm)];
  const meeting = createMeeting(palette, isCalm);
  const ground = createDeck(palette, true);
  ground.root.add(lobby.root, reception.root, meeting.root);
  root.add(stairs.root, shell.root, lift.root, guard.root, roof.root, ground.root);

  const known = new Map<string, Floor>();
  let plans: FloorPlan[] = [NOBODY];
  let hasWing = false;
  let isStranger = false;
  let [pass, words] = ['', NOTHING.labels.guard];
  let [isClosed, isIn, cut, liftDoors] = [true, false, 0, 0];
  /** The floor that is open, or null while the building is closed. */
  let open: number | null = null;
  const eye = new Vector3();
  const visitor = new Vector3();

  const floorAt = (level: number | null): Floor | null =>
    (level && known.get(plans[level - 1]?.key ?? 'none')) || null;

  /** Inside, on the stairs or in the lift. A step further to get out than to get in. */
  const isInside = ({ x, z }: Vector3, isRiding: boolean): boolean => {
    const more = isIn ? 0.5 : 0;
    const isBehindDoor = z < HALL.halfDeep + 0.1 + more && z > -HALL.halfDeep;
    const isInHall = isBehindDoor && x > -HALL.halfWide && x < rightOf(hasWing) + more;
    return isRiding || isInHall || isOnStairs(x, z);
  };

  /** For a camera in the air. */
  const levelFor = ({ focus, eye: from, reach }: Look): number | null => {
    if (isStranger) return null;
    const level = levelAt(focus, plans.length);
    eye.set(middleOf(hasWing), heightOf(level), 0).add(root.position);
    const border = reach * (hasWing ? 1.2 : 1) * (isClosed ? OPEN : CLOSED);
    return from.distanceTo(eye) > border ? null : level;
  };

  /** Opens one floor, and gives its number. Null for a closed building. */
  const openFor = (look: Look): number | null => {
    const { walker, passed } = look;
    const top = shell.height();
    if (walker?.isOnFoot) {
      [isClosed, cut] = [false, heightOf(walker.level)];
      open = walker.level;
      shell.openAt(open);
      stairs.cutAt(top + 1);
      return open;
    }
    const level = levelFor(look);
    isClosed = level === null;
    const wish = level === null ? top : heightOf(level);
    cut += (wish - cut) * (isCalm ? 1 : ease(5, passed));
    if (Math.abs(wish - cut) < 0.02) cut = wish;
    shell.cutAt(cut);
    stairs.cutAt(cut >= top ? top + 1 : cut + 0.95);
    // Whatever is higher than the plate of the shell already looks out of it.
    const shown = Math.floor(cut / STOREY + 0.1);
    open = shown > plans.length ? null : shown;
    return level;
  };

  return {
    root,
    show: ({ room, plan, ...about }: Shown): void => {
      ({ isStranger, pass } = about);
      words = about.labels.guard;
      hasWing = plan.hasWing;
      plans = plan.floors.length ? plan.floors : [NOBODY];
      for (const [key, floor] of known) {
        if (plans.some((one) => one.key === key)) continue;
        root.remove(floor.root);
        floor.dispose();
        known.delete(key);
      }
      plans.forEach(({ key, name, part, agentIds }, i) => {
        let floor = known.get(key);
        if (!floor) {
          floor = createFloor(palette, isCalm);
          floor.root.visible = false;
          known.set(key, floor);
          root.add(floor.root);
        }
        floor.root.position.y = heightOf(i + 1);
        const ids = new Set(agentIds);
        const alerts = room.alerts.filter(({ agentIds: who }) => who.some((id) => ids.has(id)));
        floor.show({
          name: part > 1 ? `${name} ${part}` : name,
          agents: room.agents.filter(({ id }) => ids.has(id)),
          alerts,
          bricks: room.bricks.filter(({ agentId }) => ids.has(agentId)),
          hasWing,
        });
      });
      const { agents } = room;
      ground.widen(hasWing);
      lobby.show(plan.floors, pass);
      meeting.show(about.meeting);
      shell.show(
        numberOf(pass) >>> 21,
        plans.length + 1,
        hasWing,
        agents.some(({ state }) => state === 'working'),
      );
      lift.show(shell.height());
      stairs.show(plans.length + 1);
      const isOnly = new Set(plans.map(({ path }) => path)).size === 1;
      roof.show((isOnly && plans[0]!.name) || pass, moodOf(agents, room.alerts));
    },

    tick: (look: Look): void => {
      const { time, passed, walker, isGuardNoticed, view } = look;
      if (walker) visitor.subVectors(walker.at, root.position);
      isIn = walker !== null && isInside(visitor, walker.isRiding);
      const level = openFor(look);
      const isOnFoot = walker !== null && walker.isOnFoot;
      ground.root.visible = open === 0;
      for (const [i, { key }] of plans.entries()) {
        const { root: floor } = known.get(key)!;
        // Nobody has to know where hundreds of hidden things are.
        floor.visible = floor.matrixWorldAutoUpdate = open === i + 1;
      }
      eye.subVectors(look.eye, root.position);
      const isAtLift = isIn && Boolean(walker?.isLiftOpen);
      // Doors have one speed, and are soft at both ends.
      const wish = isAtLift ? 1 : 0;
      const most = isCalm ? 1 : passed / DOORS;
      liftDoors += Math.min(Math.max(wish - liftDoors, -most), most);
      const isInLobby = isIn && walker !== null && walker.level === 0;
      if (open === 0) {
        ground.tick(eye.x, eye.z, isOnFoot);
        ground.openLift(slide(liftDoors));
        meeting.tick(time, passed);
        reception.tick(time, passed, isInLobby ? visitor : null);
      } else {
        floorAt(open)?.tick({ ...look, eye, isOnFoot });
        floorAt(open)?.openLift(slide(liftDoors));
      }

      const top = shell.height();
      const rider = walker?.isRiding ? walker.at.y : null;
      const shaft = isOnFoot ? top + 1 : cut + 0.95;
      lift.tick(isCalm ? 1 : passed, { top: shaft, level: level ?? 0, rider, doors: liftDoors });
      guard.tick(
        {
          time,
          passed,
          view,
          visitor: walker !== null && walker.level === 0 ? visitor : null,
          isInside: isIn,
          isNoticed: isGuardNoticed,
          isKnocking: isStranger,
          isPushing: Boolean(walker?.isPushing),
        },
        { pass, words },
      );
      roof.tick({ top, isWhole: isOnFoot || cut >= top, middle: middleOf(hasWing) });
    },

    /** Whether somebody stands at the desk in the lobby. */
    isAtDesk: (): boolean => isIn && open === 0 && reception.isAsked(visitor),
    /** What a camera beside the visitor may not go through, in the world. */
    wallsFor: ({
      at,
      level,
      isRiding,
    }: {
      at: Vector3;
      level: number;
      isRiding: boolean;
    }): Walls => {
      eye.subVectors(at, root.position);
      const { min, max } = wallsAround(eye, { level, isRiding, isInside: isIn, hasWing });
      return { min: min.add(root.position), max: max.add(root.position) };
    },
    guard,
    /** Whether the visitor on foot has come past the guard. */
    hasVisitor: (): boolean => isIn,
    highest: (): number => plans.length,
    height: shell.height,
    hasWing: (): boolean => hasWing,
    /** Null while the building is closed. */
    openLevel: (): number | null => open,
    floor: (): Floor | null => floorAt(open),
    levelOf: (key: string): number => plans.findIndex((plan) => plan.key === key) + 1,
    keyAt: (level: number): string => plans[level - 1]?.key ?? '',
    /** Where the things of a floor are measured from, in the world. */
    originOf: (level: number): Vector3 => root.position.clone().setY(heightOf(level)),
    /** The middle of a floor, in the world. */
    middleOf: (level: number): Vector3 =>
      new Vector3(middleOf(hasWing) + 1, heightOf(level), 0).add(root.position),
    whereIs: (id: string): Vector3 | null => {
      const i = plans.findIndex(({ agentIds }) => agentIds.includes(id));
      const place = i < 0 ? null : known.get(plans[i]!.key)?.whereIs(id);
      return place
        ? place
            .clone()
            .add(root.position)
            .setY(heightOf(i + 1) + place.y)
        : null;
    },
    /** Which floor of the closed building is hit. */
    levelHit: (ray: Ray): { level: number; distance: number } | null => {
      if (open !== null || isStranger) return null;
      const size = new Vector3(wideOf(hasWing), shell.height(), 14.9);
      const middle = new Vector3(middleOf(hasWing), size.y / 2, 0).add(root.position);
      const at = ray.intersectBox(new Box3().setFromCenterAndSize(middle, size), new Vector3());
      if (!at) return null;
      const level = Math.min(Math.max(Math.floor(at.y / STOREY), 0), plans.length);
      return { level, distance: at.distanceTo(ray.origin) };
    },
  };
}

export type Building = ReturnType<typeof createBuilding>;
