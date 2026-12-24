// What a body does by itself: it breathes, shifts its weight, looks around, and now and then does
// something with its hands. While it walks, the hips turn with the legs.

/** Radians: forward, around the spine to the left, and hanging things to the left side. */
export type Bend = [bone: string, forward: number, twist?: number, side?: number];

export interface Living {
  time: number;
  /** From 0 for standing to 1 for walking, and how far one step of two has come, from 0 to 1. */
  moving: number;
  step: number;
  /** Radians per second. The head looks into a curve first. */
  turning: number;
  /** Seconds since the last step, and how much of a gesture there may be, from 0 to 1. */
  still: number;
  ease: number;
  isSitting: boolean;
}

const { sin, cos, PI, max, min } = Math;
const PAUSE = 11; // seconds from one gesture to the next
const LONG = 3.4;

/** From 0 up to 1 and back, soft at both ends, with a while in between. */
function hold(at: number): number {
  const edge = min(at / 0.22, (1 - at) / 0.22, 1);
  return at <= 0 || at >= 1 ? 0 : edge * edge * (3 - 2 * edge);
}

/** Looks at the watch, thinks with a hand at the chin, and stretches the back, in turn. */
const GESTURES: ((share: number, time: number) => Bend[])[] = [
  (s) => [
    ['Bip01_L_UpperArm', 0.75 * s, -0.25 * s],
    ['Bip01_L_Forearm', 1.35 * s, -0.75 * s],
    ['Bip01_Head', -0.32 * s, 0.22 * s],
  ],
  (s, time) => [
    ['Bip01_R_UpperArm', 0.55 * s, 0.1 * s, -0.06 * s],
    ['Bip01_R_Forearm', 1.75 * s, 0.35 * s],
    ['Bip01_Head', -0.08 * s, 0.1 * s * sin(time), 0.12 * s],
  ],
  (s) => [
    ['Bip01_Spine1', -0.16 * s],
    ['Bip01_Spine2', -0.12 * s],
    ['Bip01_L_UpperArm', -0.3 * s, 0, 0.22 * s],
    ['Bip01_R_UpperArm', -0.3 * s, 0, -0.22 * s],
    ['Bip01_Head', 0.18 * s],
  ],
];

export function livingOf({ time, moving, step, turning, still, ease, isSitting }: Living): Bend[] {
  const calm = 1 - moving;
  const breath = sin(time * 1.7);
  // From one leg to the other, and there for a while.
  const weight = isSitting ? 0 : Math.tanh(sin(time * 0.42) * 2.6) * calm;
  const look = (sin(time * 0.31) + sin(time * 0.83 + 1.3) * 0.6) * 0.3 * calm;
  const swing = sin(step * 2 * PI) * moving;
  const curve = max(min(turning * 0.12, 0.4), -0.4) * moving;
  const [left, right] = [max(-weight, 0), max(weight, 0)];
  const list: Bend[] = [
    // The legs hang on the first bone of the spine, so nothing that only the back does belongs there.
    ['Bip01_Pelvis', 0, -swing * 0.08],
    ['Bip01_Spine1', -0.028 * breath * (0.5 + calm / 2), swing * 0.08, -weight * 0.03],
    ['Bip01_Spine2', -0.022 * breath, look * 0.15 + curve * 0.3],
    ['Bip01_Neck', 0, look * 0.4 + curve * 0.4, weight * 0.03],
    ['Bip01_Head', 0.035 * sin(time * 0.57), look * 0.6 + curve * 0.5],
    ['Bip01_L_UpperArm', 0.05 * sin(time * 0.9) * calm, 0, (0.05 + 0.02 * breath) * calm],
    ['Bip01_R_UpperArm', 0.05 * cos(time * 0.8) * calm, 0, (-0.05 - 0.02 * breath) * calm],
    ['Bip01_L_Forearm', (0.1 + 0.05 * sin(time * 0.7)) * calm],
    ['Bip01_R_Forearm', (0.1 + 0.05 * cos(time * 0.6)) * calm],
  ];
  if (isSitting) return list;
  // The leg without weight on it is a little bent. Longer steps than in the clips need fewer of them.
  list.push(
    ['Bip01_L_Thigh', 0.13 * right + 0.08 * swing, 0, -weight * 0.055],
    ['Bip01_L_Calf', -0.25 * right],
    ['Bip01_R_Thigh', 0.13 * left - 0.08 * swing, 0, -weight * 0.055],
    ['Bip01_R_Calf', -0.25 * left],
  );
  if (still > PAUSE) {
    const turn = Math.floor(still / PAUSE) - 1;
    const share = hold((still % PAUSE) / LONG) * ease;
    if (share) list.push(...GESTURES[turn % GESTURES.length]!(share, time));
  }
  return list;
}
