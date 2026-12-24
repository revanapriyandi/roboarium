// One floor of the building: the office of a project, with everybody and everything in it.
import { Group, type Quaternion, type Raycaster, Vector3 } from 'three';

import type { Agent, Alert, Brick } from '../../shared/types.ts';
import { clean } from './clean.ts';
import { createCrew } from './crew.ts';
import { createEquipment } from './equipment.ts';
import { chiefsOf } from './floors.ts';
import { createHall } from './hall.ts';
import { GATE, rightOf } from './house.ts';
import { createLinks } from './links.ts';
import { lookOf } from './looks.ts';
import { createNameplate, moodOf } from './nameplate.ts';
import type { Palette } from './palette.ts';
import { type Line, railsOf } from './rails.ts';
import { createTower } from './tower.ts';
import { windowsOf } from './windows.ts';
import { createWing } from './wing.ts';

export interface FloorPart {
  name: string;
  agents: Agent[];
  alerts: Alert[];
  bricks: Brick[];
  hasWing: boolean;
}

export interface Moment {
  time: number;
  passed: number;
  /** The robot that is selected or under the mouse. */
  noticed: string | null;
  eye: Vector3;
  view: Quaternion;
  /** The camera is in the building, and not above it. */
  isOnFoot: boolean;
}

/** What the lobby and all floors above it have in common. */
export function createDeck(palette: Palette, isLobby: boolean) {
  const [hall, wing] = [createHall(palette, isLobby), createWing(palette, isLobby)];
  const [left, x, far] = [-9.95, rightOf(false) - 0.1, rightOf(true) - 0.1];
  // The front of the lobby has a gap for the door.
  const front: Line[] = isLobby
    ? [
        [left, 7.2, GATE.x - GATE.half - 0.1, 7.2],
        [GATE.x + GATE.half + 0.1, 7.2, x, 7.2],
      ]
    : [[left, 7.2, x, 7.2]];
  const side: Line[] = [[x, -7, x, 7.2]];
  const wide: Line[] = [
    [x, 7.2, far, 7.2],
    [far, -7, far, 7.2],
  ];
  // The same edges twice: low rails for a camera in the air, and real walls for somebody on foot.
  const rails = [front, side, wide].map((lines) => railsOf(palette, lines));
  const walls = [front, side, wide].map((lines) => windowsOf(palette, lines, isLobby));
  const root = new Group();
  root.add(hall.root, wing.root, ...rails, ...walls);
  let isWide = false;
  return {
    root,
    left: hall.left,
    widen: (hasWing: boolean): void => {
      isWide = hasWing;
      wing.root.visible = hasWing;
    },
    /** Walls between the visitor and the room step aside. */
    openLift: hall.openLift,
    tick: (eyeX: number, eyeZ: number, isOnFoot: boolean): void => {
      hall.tick(eyeX, eyeZ, isOnFoot);
      wing.tick(eyeZ, isOnFoot);
      [rails, walls].forEach((edges, isWall) =>
        edges.forEach((edge, i) => {
          edge.visible = isOnFoot === Boolean(isWall) && (!i || (i === 2) === isWide);
        }),
      );
    },
  };
}

export function createFloor(palette: Palette, isCalm: boolean) {
  const deck = createDeck(palette, false);
  const { root } = deck;
  const crew = createCrew(root, palette, isCalm);
  const tower = createTower(palette);
  const links = createLinks(palette);
  const equipment = createEquipment(palette);
  const nameplate = createNameplate(palette);
  root.add(equipment.root, tower.root, links.root, nameplate.root);
  const placeOf = (id: string): Vector3 | null => crew.get(id)?.root.position ?? null;

  return {
    root,
    show: ({ name, agents, alerts, bricks, hasWing }: FloorPart): void => {
      deck.widen(hasWing);
      crew.show(agents, alerts, hasWing ? chiefsOf(agents) : new Set(), Date.now());
      equipment.show(agents);
      nameplate.show(name, moodOf(agents, alerts));
      links.show(
        alerts.flatMap(({ type, agentIds: [a, b] }): [string, string][] =>
          type === 'conflict' && a && b ? [[a, b]] : [],
        ),
      );
      tower.show(bricks, (id) => {
        const isLead = agents.some((agent) => agent.id === id && !agent.parentId);
        const from = placeOf(id)?.clone().setY(1.3) ?? new Vector3(0, 7, 0);
        return { from, tint: lookOf(id, isLead).accent };
      });
    },
    /** Only for the floor that somebody sees. `eye` is measured from the middle of the building. */
    openLift: deck.openLift,
    tick: ({ time, passed, noticed, eye, view, isOnFoot }: Moment): void => {
      deck.tick(eye.x, eye.z, isOnFoot);
      nameplate.root.visible = !isOnFoot;
      equipment.onWall.visible = deck.left.visible;
      crew.tick(passed, noticed, view);
      tower.tick(time, passed);
      links.tick(isCalm ? 0 : time, placeOf);
      equipment.tick(
        time,
        isCalm ? 0 : passed,
        (kind) => crew.members().some(({ feeling, walk }) => feeling.kind === kind && !walk),
        crew.occupants(),
      );
    },
    robots: () => crew.members().map(({ target }) => target),
    pile: tower.height,
    hitBrick: (ray: Raycaster) => tower.hit(ray),
    /** Measured from the middle of this floor. */
    whereIs: placeOf,
    dispose: (): void => clean(root),
  };
}

export type Floor = ReturnType<typeof createFloor>;
