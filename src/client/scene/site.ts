// The workshop of one project, with everybody and everything in it.
import { Group, type Quaternion, type Raycaster, Vector3 } from 'three';

import type { Agent, Alert, Brick } from '../../shared/types.ts';
import { clean } from './clean.ts';
import { createCrew } from './crew.ts';
import { createEquipment } from './equipment.ts';
import { createHall } from './hall.ts';
import { createLinks } from './links.ts';
import { lookOf } from './looks.ts';
import { createNameplate } from './nameplate.ts';
import type { Palette } from './palette.ts';
import { createShell } from './shell.ts';
import { createStorm, isTrouble } from './storm.ts';
import { createTower } from './tower.ts';
import type { Point } from './world/lots.ts';

export interface SitePart {
  name: string;
  agents: Agent[];
  alerts: Alert[];
  bricks: Brick[];
}

export interface Moment {
  time: number;
  passed: number;
  /** The robot that is selected or under the mouse. */
  noticed: string | null;
  eye: Vector3;
  /** The distance from which a whole workshop fills the window. */
  reach: number;
  view: Quaternion;
}

export function createSite([x, z]: Point, palette: Palette, isCalm: boolean) {
  const root = new Group();
  root.position.set(x, 0, z);
  const hall = createHall(palette);
  /** Nobody sees it when the house is closed, and then it is not drawn. */
  const inside = new Group();
  const crew = createCrew(inside, palette, isCalm);
  const tower = createTower(palette);
  const links = createLinks(palette);
  const equipment = createEquipment(palette);
  const nameplate = createNameplate(palette);
  const storm = createStorm(palette);
  const shell = createShell(palette);
  const middle = root.position;
  inside.add(equipment.root, tower.root, links.root);
  root.add(hall.root, inside, shell.root, nameplate.root, storm.root);
  const placeOf = (id: string): Vector3 | null => crew.get(id)?.root.position ?? null;

  return {
    root,
    show: ({ name, agents, alerts, bricks }: SitePart): void => {
      crew.show(agents, alerts, Date.now());
      equipment.show(agents);
      shell.show(
        name,
        agents.length,
        agents.some(({ state }) => state === 'working'),
      );
      storm.show(alerts.some(({ type }) => isTrouble(type)));
      nameplate.show(
        name,
        agents.some(({ state }) => state === 'asking'),
      );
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
    tick: ({ time, passed, noticed, eye, reach, view }: Moment): void => {
      shell.tick(isCalm ? 1 : passed, eye.distanceTo(middle), reach);
      inside.visible = shell.share() < 1;
      nameplate.lift(shell.share(), shell.height());
      storm.root.position.y = shell.share() * Math.max(shell.height() - 6, 0);
      hall.tick(eye.x - x, eye.z - z, shell.share() > 0);
      equipment.onWall.visible = hall.left.visible;
      crew.tick(passed, noticed, view);
      tower.tick(time, passed);
      storm.tick(isCalm ? 0 : time, passed);
      links.tick(isCalm ? 0 : time, placeOf);
      equipment.tick(
        time,
        isCalm ? 0 : passed,
        (kind) => crew.members().some(({ feeling, walk }) => feeling.kind === kind && !walk),
        crew.occupants(),
      );
    },
    height: shell.height,
    isClosed: (): boolean => shell.share() > 0.5,
    robots: () => crew.members().map(({ target }) => target),
    hitBrick: (ray: Raycaster) => tower.hit(ray),
    /** Where a robot of this workshop is in the world. */
    whereIs: (id: string): Vector3 | null => {
      const place = placeOf(id);
      return place && place.clone().add(root.position);
    },
    dispose: (): void => clean(root),
  };
}

export type Site = ReturnType<typeof createSite>;
