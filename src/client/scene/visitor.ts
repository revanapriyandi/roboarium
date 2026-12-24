// You: the only human in the world, so that nobody takes you for a robot.
// The model comes from Microsoft Rocketbox (MIT), see models/README.md.
import { AnimationMixer, Group, Mesh, type Object3D } from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

import file from '../models/visitor.glb?url';
import { ease } from './kit.ts';

/** How fast the feet of the model go over the ground, in metres per second. */
const PACE = { Walk: 1.4, Run: 3.07 };
/** Between these speeds walking turns into running. */
const [STROLL, JOG] = [3.2, 4.6];

let loading: Promise<GLTF> | null = null;
/** Once for all scenes. Otherwise the visitor would be gone for a moment at every sunset. */
const load = (): Promise<GLTF> => (loading ??= new GLTFLoader().loadAsync(file));

type Clip = 'Idle' | 'Walk' | 'Run';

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
  let move = (_passed: number, _speed: number): void => undefined;

  load()
    .then(({ scene, animations }) => {
      const model = clone(scene);
      dress(model);
      root.add(model);
      const mixer = new AnimationMixer(model);
      const clip = (name: Clip) => {
        const action = mixer.clipAction(animations.find((one) => one.name === name)!);
        return action.play().setEffectiveWeight(name === 'Idle' ? 1 : 0);
      };
      const [idle, walk, run] = [clip('Idle'), clip('Walk'), clip('Run')];
      mixer.update(0);
      if (isCalm) return;
      let [moving, running] = [0, 0];
      move = (passed, speed) => {
        const share = ease(10, passed);
        moving += (Math.min(speed / 1.2, 1) - moving) * share;
        const wish = Math.min(Math.max((speed - STROLL) / (JOG - STROLL), 0), 1);
        running += (wish - running) * share;
        idle.setEffectiveWeight(1 - moving);
        walk.setEffectiveWeight(moving * (1 - running)).setEffectiveTimeScale(speed / PACE.Walk);
        run.setEffectiveWeight(moving * running).setEffectiveTimeScale(speed / PACE.Run);
        mixer.update(passed);
      };
    })
    .catch((error: unknown) => console.error('The visitor could not be loaded.', error));

  return {
    root,
    /** `speed` in metres per second. */
    tick: (passed: number, speed: number): void => move(passed, speed),
  };
}
