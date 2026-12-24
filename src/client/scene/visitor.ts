// You: the only human in the world, so that nobody takes you for a robot.
// The model comes from Microsoft Rocketbox (MIT), see models/README.md.
import { Group, Mesh, type Object3D } from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

import file from '../models/visitor.glb?url';
import { createGait, type Moves } from './gait.ts';
import type { Manner } from './manner.ts';

let loading: Promise<GLTF> | null = null;
/** Once for all scenes. Otherwise the visitor would be gone for a moment at every sunset. */
const load = (): Promise<GLTF> => (loading ??= new GLTFLoader().loadAsync(file));

function dress(model: Object3D): void {
  model.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    [one.castShadow, one.receiveShadow] = [true, true];
    // Its size is that of the first pose, and it would vanish at the edge of the picture.
    one.frustumCulled = false;
  });
}

export function createVisitor(isCalm: boolean) {
  const root = new Group();
  let move = (_passed: number, _moves: Moves): void => undefined;
  let manner: Manner | null = null;

  load()
    .then(({ scene, animations }) => {
      const model = clone(scene);
      dress(model);
      root.add(model);
      move = createGait(model, animations, isCalm);
    })
    .catch((error: unknown) => console.error('The visitor could not be loaded.', error));

  return {
    root,
    /** Takes the phone or the laptop out, bends down, or stops with it. */
    hold: (next: Manner | null): void => {
      manner = next;
    },
    tick: (passed: number, moves: Omit<Moves, 'manner'>): void =>
      move(passed, { ...moves, manner }),
  };
}
