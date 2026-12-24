// Takes the visitor through the world: with the keys, or to a point that was clicked.
import { Vector3 } from 'three';

import { ease } from './kit.ts';
import { nearest } from './places.ts';
import { createVisitor } from './visitor.ts';
import { EDGE, LEVEL } from './world/lots.ts';
import { pushOut, type Solids } from './world/solids.ts';

export const WALK = 2.8; // metres per second
const RUN_FROM = 8; // metres to a clicked point
const BODY = 0.35;
/** Shorter than any wall is thick, so that a slow computer cannot step through one. */
const STEP = 0.3;
const GIVE_UP = 0.4; // seconds without getting on

interface Ground {
  solids: Solids;
  heightAt: (x: number, z: number) => number;
}

export function createWalker(isCalm: boolean) {
  const visitor = createVisitor(isCalm);
  const at = visitor.root.position;
  const [way, before] = [new Vector3(), new Vector3()];
  let goal: Vector3 | null = null;
  let stuck = 0;
  at.y = LEVEL;

  const towardsGoal = (): void => {
    if (!goal) return;
    way.subVectors(goal, at).setY(0);
    const left = way.length();
    if (left < 0.15) goal = null;
    way.setLength(Math.min(WALK * (left > RUN_FROM ? 2 : 1), left * 6));
  };

  return {
    root: visitor.root,
    at,
    put: (x: number, z: number, turn: number): void => {
      goal = null;
      at.set(x, LEVEL, z);
      visitor.root.rotation.y = turn;
    },
    goTo: (point: Vector3): void => {
      [goal, stuck] = [point.clone(), 0];
    },
    /** `keys` is the speed that the keys ask for. They win over a clicked point. */
    tick: (passed: number, keys: Vector3, { solids, heightAt }: Ground): void => {
      way.copy(keys);
      if (way.length() > 0.2) goal = null;
      else towardsGoal();
      const wanted = way.length() * passed;
      const steps = Math.max(Math.ceil(wanted / STEP), 1);
      before.copy(at);
      for (let i = 0; i < steps; i++) {
        at.addScaledVector(way, passed / steps);
        pushOut(at, solids, BODY);
      }
      at.x = Math.min(Math.max(at.x, -EDGE), EDGE);
      at.z = Math.min(Math.max(at.z, -EDGE), EDGE);
      at.y += (heightAt(at.x, at.z) - at.y) * ease(14, passed);
      const gone = Math.hypot(at.x - before.x, at.z - before.z);
      stuck = goal && gone < wanted * 0.25 ? stuck + passed : 0;
      if (stuck > GIVE_UP) goal = null;
      if (wanted > 0.2 * passed) {
        const turn = nearest(Math.atan2(way.x, way.z) - visitor.root.rotation.y);
        visitor.root.rotation.y += turn * ease(12, passed);
      }
      visitor.tick(passed, passed ? Math.min(gone, wanted) / passed : 0);
    },
  };
}
