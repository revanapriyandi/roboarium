// Bends the bones of the visitor on top of what the animations did with them, so that every pose
// fades in and out.
import { type Object3D, Quaternion, Vector3 } from 'three';

import type { Bend } from './life.ts';

export const SIT: Bend[] = [
  ['Bip01_L_Thigh', 1.5, 0.08],
  ['Bip01_R_Thigh', 1.5, -0.08],
  ['Bip01_L_Calf', -1.45],
  ['Bip01_R_Calf', -1.45],
  ['Bip01_L_UpperArm', 0.45],
  ['Bip01_R_UpperArm', 0.45],
  ['Bip01_L_Forearm', 0.55],
  ['Bip01_R_Forearm', 0.55],
];
export const JUMP: Bend[] = [
  ['Bip01_L_Thigh', 0.8],
  ['Bip01_R_Thigh', 0.25],
  ['Bip01_L_Calf', -1.15],
  ['Bip01_R_Calf', -0.75],
  ['Bip01_L_UpperArm', 0.35, 0, 0.45],
  ['Bip01_R_UpperArm', 0.6, 0, -0.45],
  ['Bip01_L_Forearm', 0.5],
  ['Bip01_R_Forearm', 0.5],
  ['Bip01_Spine1', 0.12],
];
/** Knees that take the weight, after a jump or before one. */
export const LAND: Bend[] = [
  ['Bip01_L_Thigh', 0.75],
  ['Bip01_R_Thigh', 0.75],
  ['Bip01_L_Calf', -1.3],
  ['Bip01_R_Calf', -1.3],
  ['Bip01_L_Foot', 0.55],
  ['Bip01_R_Foot', 0.55],
  ['Bip01_Spine1', 0.22],
];

const UP = new Vector3(0, 1, 0);

export function createLimbs(model: Object3D) {
  const bones = new Map<string, Object3D>();
  model.traverse((one) => bones.set(one.name, one));
  const [aside, ahead] = [new Vector3(), new Vector3()];
  const [parent, turn, part] = [new Quaternion(), new Quaternion(), new Quaternion()];

  /**
   * How every bone was before it was bent. The animations only write a bone when its value changes,
   * so one that they hold still would otherwise be bent further with every picture.
   */
  const before = new Map<Object3D, Quaternion>();

  /** Takes all bends back. Before the animations go on. */
  const reset = (): void => {
    for (const [bone, was] of before) bone.quaternion.copy(was);
    before.clear();
  };

  /** `facing` is which way the body looks, and `share` goes from 0 to 1. */
  const bend = (facing: number, bends: Bend[], share = 1): void => {
    if (share < 0.01) return;
    aside.set(-Math.cos(facing), 0, Math.sin(facing));
    ahead.set(Math.sin(facing), 0, Math.cos(facing));
    for (const [name, forward, twist = 0, side = 0] of bends) {
      const bone = bones.get(name);
      if (!bone?.parent) continue;
      if (!before.has(bone)) before.set(bone, bone.quaternion.clone());
      bone.parent.getWorldQuaternion(parent);
      turn.setFromAxisAngle(aside, forward * share);
      if (twist) turn.premultiply(part.setFromAxisAngle(UP, twist * share));
      if (side) turn.premultiply(part.setFromAxisAngle(ahead, side * share));
      turn.multiply(parent);
      bone.quaternion.premultiply(parent.invert().multiply(turn));
    }
  };
  return { bend, reset };
}
