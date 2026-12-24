// What a click means: a robot, a guard, a thing in the building, or a whole building.
import type { Camera, Ray } from 'three';

import type { Building } from './building.ts';
import type { createNeighbours } from './neighbours.ts';
import type { createOffers } from './offers.ts';
import type { SceneOptions } from './options.ts';
import { createPointer, type Hit } from './pointer.ts';
import { stationHit } from './stations.ts';

interface Parts {
  camera: Camera;
  building: Building;
  neighbours: ReturnType<typeof createNeighbours>;
  offers: ReturnType<typeof createOffers>;
  options: SceneOptions;
  isOnFoot: () => boolean;
  /** Goes to a floor. */
  visit: (level: number) => void;
}

export function createHands(canvas: HTMLCanvasElement, parts: Parts) {
  const { camera, building, neighbours, offers, options, isOnFoot, visit } = parts;
  let hovered: Hit = null;

  const onGround = (ray: Ray): void => {
    // On foot a click uses what stands within reach, and never makes anybody walk.
    if (isOnFoot()) {
      const thing = offers.hit(ray);
      return thing ? options.onUse(thing) : undefined;
    }
    const level = building.openLevel();
    const thing = level ? stationHit(ray, building.originOf(level)) : null;
    if (thing) return options.onUse(thing);
    // A closed building opens at the floor that was clicked.
    const [house, other] = [building.levelHit(ray), neighbours.hit(ray)];
    if (house && (other === null || house.distance < other)) return visit(house.level);
    if (other !== null && level === null) options.onGuard('other');
  };

  const pointer = createPointer(
    canvas,
    {
      camera,
      targets: () => [
        ...(building.floor()?.robots() ?? []),
        building.guard.target,
        ...neighbours.guards().map(({ target }) => target),
      ],
      hitBrick: (ray) => building.floor()?.hitBrick(ray) ?? null,
    },
    {
      onPick: options.onPick,
      onGuard: (guard) => {
        if (offers.offer() === 'card') offers.act();
        else options.onGuard(guard);
      },
      onGround,
      onHover: (hit, x, y) => {
        hovered = hit;
        options.onHover(hit, x, y);
      },
    },
  );
  return {
    ...pointer,
    agent: (): string | null => (hovered && 'agentId' in hovered ? hovered.agentId : null),
    isOnGuard: (): boolean => hovered !== null && 'guard' in hovered && hovered.guard === 'home',
  };
}
