// The mode in which the visitor walks through the world: where to begin, and whom to talk to.
import { type Mesh, Plane, type Ray, Vector3 } from 'three';

import type { Site } from './site.ts';
import { createWalker } from './walker.ts';
import { heightAt, solidsOf, type Solids } from './world/solids.ts';

/** In front of the steps of a workshop. */
const START = { x: 1.7, z: 12.6 };
/** Close enough to talk to a robot. */
const REACH = 2.6;
const ROBOT = 0.45;
const FLOOR = new Plane(new Vector3(0, 1, 0), 0);

export function createWalk(isCalm: boolean, onNear: (agentId: string | null) => void) {
  const walker = createWalker(isCalm);
  const spot = new Vector3();
  let land: Solids = { boxes: [], circles: [] };
  let isTaken = (_: number): boolean => false;
  let isOn = false;
  let near: string | null = null;
  walker.root.visible = false;
  // The scene is made anew with every change of the light, and nobody is near yet.
  onNear(null);

  const meet = (id: string | null): void => {
    if (id !== near) onNear(id);
    near = id;
  };

  return {
    root: walker.root,
    isOn: (): boolean => isOn,
    near: (): string | null => near,
    at: walker.at,
    switchTo: (on: boolean): void => {
      isOn = on;
      walker.root.visible = on;
      if (!on) meet(null);
    },
    put: ({ x, z }: Vector3, turn: number): void => walker.put(x, z, turn),
    startAt: ({ x, z }: Vector3): void => walker.put(x + START.x, z + START.z, Math.PI),
    goTo: (ray: Ray): void => {
      const point = ray.intersectPlane(FLOOR, spot);
      if (isOn && point) walker.goTo(point);
    },
    /** Workshops come and go, and trees with them. */
    show: (taken: (lot: number) => boolean): void => {
      isTaken = taken;
      land = solidsOf(taken);
    },
    tick: (passed: number, keys: Vector3, sites: Site[], cars: Solids['boxes']): void => {
      if (!isOn) return;
      let [closest, distance]: [string | null, number] = [null, REACH];
      const robots = sites
        .flatMap((site) => site.robots())
        .map((target: Mesh) => {
          target.getWorldPosition(spot);
          const away = Math.hypot(spot.x - walker.at.x, spot.z - walker.at.z);
          if (away < distance) [closest, distance] = [String(target.userData.id), away];
          return [spot.x, spot.z, ROBOT] as [number, number, number];
        });
      walker.tick(passed, keys, {
        solids: { boxes: [...land.boxes, ...cars], circles: [...land.circles, ...robots] },
        heightAt: (x, z) => heightAt(x, z, isTaken),
      });
      meet(closest);
    },
  };
}
