// What the visitor holds while they talk to an agent, and how they hold it. The phone goes along
// with the hand, and the laptop lies on the knees.
import { Group, type Mesh, type Object3D, Quaternion, Vector3 } from 'three';

import type { Screen } from './closeup.ts';
import { box, ease, group, lit, matte } from './kit.ts';
import type { Bend } from './life.ts';
import type { createLimbs } from './limbs.ts';
import type { Manner } from './manner.ts';

const { sin, max } = Math;
/** Radians between the keys of the laptop and its screen. */
const OPEN = 1.9;
/** Of the knees above the seat, and before the hips. */
const LAP = { high: 0.2, ahead: 0.4 };

/** On which one can read, in metres. */
const GLASS = { phone: [0.072, 0.15], laptop: [0.33, 0.205] } as const;
/** The screens look back at who holds them. */
const BACK = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);

/** Whoever talks face to face bends down as well, but there is nothing to read. */
type Pose = Exclude<Manner, 'computer'>;
const poseOf = (manner: Manner | null): Pose | null => (manner === 'computer' ? 'lean' : manner);

/** `s` is the time in seconds: thumbs and fingers write. */
const POSES: Record<Pose, (s: number) => Bend[]> = {
  phone: (s) => [
    ['Bip01_R_UpperArm', 0.5, 0.1],
    ['Bip01_R_Forearm', 1.28, 0.5],
    ['Bip01_L_UpperArm', 0.45, -0.1],
    ['Bip01_L_Forearm', 1.16 + max(sin(s * 7), 0) * 0.05, -0.62],
    ['Bip01_Neck', -0.14],
    ['Bip01_Head', -0.3],
  ],
  laptop: (s) => [
    ['Bip01_L_UpperArm', 0.02],
    ['Bip01_R_UpperArm', 0.02],
    ['Bip01_L_Forearm', 0.42 + sin(s * 9) * 0.03, -0.3],
    ['Bip01_R_Forearm', 0.42 + sin(s * 11 + 1) * 0.03, 0.3],
    ['Bip01_Spine2', -0.1],
    ['Bip01_Neck', -0.12],
    ['Bip01_Head', -0.22],
  ],
  // The arms hang on the back, so they have to make up for it.
  lean: (s) => [
    ['Bip01_Spine1', -0.4 + sin(s * 1.1) * 0.015],
    ['Bip01_Spine2', -0.3],
    ['Bip01_Neck', 0.12],
    ['Bip01_Head', 0.22 + sin(s * 0.7) * 0.04, sin(s * 0.45) * 0.1],
    ['Bip01_L_UpperArm', 1.05],
    ['Bip01_R_UpperArm', 1.05],
    ['Bip01_L_Forearm', 0.25],
    ['Bip01_R_Forearm', 0.25],
    ['Bip01_L_Thigh', 0.3],
    ['Bip01_R_Thigh', 0.3],
    ['Bip01_L_Calf', -0.5],
    ['Bip01_R_Calf', -0.5],
    ['Bip01_L_Foot', 0.2],
    ['Bip01_R_Foot', 0.2],
  ],
};
const NAMES = Object.keys(POSES) as Pose[];

function phoneOf() {
  const [case_, glass] = [matte('#20262b', 0.4), lit('#bfe9ff', 1.1)];
  const screen = box([...GLASS.phone, 0.004], glass, [0, 0, -0.006], 0.002);
  return { root: group(box([0.082, 0.168, 0.011], case_, [0, 0, 0], 0.005), screen), screen };
}

function laptopOf() {
  const [shell, keys, glass] = [matte('#aeb8bd', 0.45), matte('#20262b'), lit('#bfe9ff', 0.9)];
  const screen = box([...GLASS.laptop, 0.004], glass, [0, 0.125, -0.007], 0.002);
  const lid = group(box([0.36, 0.24, 0.012], shell, [0, 0.12, 0], 0.005), screen);
  lid.position.set(0, 0.012, 0.125);
  const root = group(
    box([0.36, 0.018, 0.25], shell, [0, 0, 0], 0.006),
    box([0.31, 0.006, 0.12], keys, [0, 0.01, 0.03], 0.002),
    lid,
  );
  return { root, lid, screen };
}

export function createGadgets(model: Object3D, limbs: ReturnType<typeof createLimbs>) {
  const [mobile, laptop] = [phoneOf(), laptopOf()];
  const { root: phone } = mobile;
  const things = new Group();
  things.add(phone, laptop.root);
  const hand = model.getObjectByName('Bip01_R_Hand')!;
  const shares: Record<Pose, number> = { phone: 0, laptop: 0, lean: 0 };
  const spot = new Vector3();
  let time = 0;

  return {
    root: things,
    /** The screen in the hands, once it is out. */
    screen: (manner: Manner | null): Screen | null => {
      if ((manner !== 'phone' && manner !== 'laptop') || shares[manner] < 0.9) return null;
      const glass: Mesh = (manner === 'phone' ? mobile : laptop).screen;
      glass.updateWorldMatrix(true, false);
      const [wide, high] = GLASS[manner];
      const turn = glass.getWorldQuaternion(new Quaternion()).multiply(BACK);
      const at = new Vector3(0, 0, -0.002).applyMatrix4(glass.matrixWorld);
      return { at, turn, wide, high };
    },
    /** `calm` is 1 for somebody who stands or sits still, and less for one who walks. */
    bend: (passed: number, facing: number, manner: Manner | null, calm: number): void => {
      time += passed;
      for (const name of NAMES) {
        shares[name] += ((name === poseOf(manner) ? 1 : 0) - shares[name]) * ease(6, passed);
        // Whoever walks reads on, but nobody walks bent over.
        const most = name === 'phone' ? 0.45 + calm * 0.55 : calm;
        limbs.bend(facing, POSES[name](time), shares[name] * most);
      }
    },
    /** After the body has its place. `seat` is the height of what the visitor sits on. */
    hold: (seat: number): void => {
      phone.visible = shares.phone > 0.05;
      laptop.root.visible = shares.laptop > 0.05;
      if (phone.visible) {
        hand.updateWorldMatrix(true, false);
        things.parent?.worldToLocal(spot.setFromMatrixPosition(hand.matrixWorld));
        // Out of the pocket, and on the way up it turns towards the face.
        phone.position.set(spot.x + 0.035, spot.y + 0.075, spot.z + 0.075);
        phone.rotation.x = 0.75 * shares.phone;
        phone.scale.setScalar(Math.min(shares.phone * 1.6, 1));
      }
      if (!laptop.root.visible) return;
      const { laptop: share } = shares;
      laptop.root.position.set(0, seat + LAP.high, LAP.ahead);
      laptop.root.scale.setScalar(Math.min(share * 1.6, 1));
      laptop.lid.rotation.x = -Math.PI / 2 + (OPEN - 0.05) * share;
    },
  };
}
