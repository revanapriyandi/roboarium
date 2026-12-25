// You: the only human in the world, so that nobody takes you for a robot.
// The model comes from Microsoft Rocketbox (MIT), see models/README.md.
import { Group, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

import file from '../models/visitor.glb?url';
import { createGait, type Moves } from './gait.ts';
import type { Manner } from './manner.ts';
import { createShirt } from './shirt.ts';

let loading: Promise<GLTF> | null = null;
/** Once for all scenes. Otherwise the visitor would be gone for a moment at every sunset. */
export const loadVisitor = (): Promise<GLTF> => (loading ??= new GLTFLoader().loadAsync(file));

function dress(model: Object3D, shirt: ReturnType<typeof createShirt> | null): void {
  model.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    [one.castShadow, one.receiveShadow] = [true, true];
    // Its size is that of the first pose, and it would vanish at the edge of the picture.
    one.frustumCulled = false;
    const { material } = one;
    if (shirt && material instanceof MeshStandardMaterial && material.name === 'body') {
      one.material = shirt.dye(material);
    }
  });
}

/** `onStep` is only there for the visitor in front of the page, who also has a shirt of their own. */
export function createVisitor(isCalm: boolean, onStep?: (loud: number) => void) {
  const shirt = onStep ? createShirt() : null;
  const root = new Group();
  let gait: ReturnType<typeof createGait> | null = null;
  let manner: Manner | null = null;

  loadVisitor()
    .then(({ scene, animations }) => {
      const model = clone(scene);
      dress(model, shirt);
      root.add(model);
      gait = createGait(model, animations, isCalm, onStep);
    })
    .catch((error: unknown) => console.error('The visitor could not be loaded.', error));

  return {
    root,
    wear: (colour: string): void => shirt?.wear(colour),
    /** Takes the phone or the laptop out, bends down, or stops with it. */
    hold: (next: Manner | null): void => {
      manner = next;
    },
    /** What they read on, once it is in their hands. */
    screen: () => gait?.screen(manner) ?? null,
    tick: (passed: number, moves: Omit<Moves, 'manner'>): void =>
      gait?.tick(passed, { ...moves, manner }),
  };
}
