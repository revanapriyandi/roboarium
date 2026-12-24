// What a body does: for the work it has, and on top of that for what it feels.
import type { Emotion } from './face.ts';

export type Mood =
  | 'typing'
  | 'reading'
  | 'checking'
  | 'watching'
  | 'cranking'
  | 'thinking'
  | 'waving'
  | 'resting'
  | 'sleeping'
  | 'drooping'
  | 'rolling'
  | 'saluting'
  | 'scanning'
  | 'refusing'
  | 'stopping'
  | 'raging';

export interface Pose {
  /** Of the head: down, sideways, to the shoulder. */
  nod: number;
  turn: number;
  tilt: number;
  /** Of the arms, up. */
  right: number;
  left: number;
  /** Of the whole body: up, and forwards. */
  hop: number;
  lean: number;
  /** Brightness of the eyes. */
  light: number;
}

export const CALM: Pose = {
  nod: 0,
  turn: 0,
  tilt: 0,
  right: 0,
  left: 0,
  hop: 0,
  lean: 0,
  light: 0.9,
};

const { abs, max, sin } = Math;

const POSES: Record<Mood, (time: number) => Partial<Pose>> = {
  typing: (s) => ({
    nod: 0.2 + sin(s * 2.1) * 0.05,
    turn: sin(s * 1.5) * 0.14,
    lean: 0.06,
    right: 0.12 + max(sin(s * 13), 0) * 0.2,
    left: 0.12 + max(sin(s * 13 + 2.4), 0) * 0.2,
    light: 1.6 + sin(s * 5) * 0.4,
  }),
  // The eyes go along the lines, and now and then a page is turned.
  reading: (s) => ({
    nod: 0.26,
    turn: ((s * 0.55) % 1) * 0.3 - 0.15,
    tilt: sin(s * 0.5) * 0.05,
    right: 0.42 + max(sin(s * 0.9), 0) ** 12 * 0.5,
    left: 0.42,
    light: 1.2,
  }),
  // At the computer: the eyes go over the screen, and one hand scrolls.
  watching: (s) => ({
    nod: 0.16 + sin(s * 0.7) * 0.05,
    turn: sin(s * 1.1) * 0.16,
    lean: 0.07,
    left: 0.12,
    right: 0.14 + max(sin(s * 2.3), 0) ** 4 * 0.12,
    light: 1.4,
  }),
  checking: (s) => ({
    nod: sin(s * 0.8) * 0.1,
    turn: 0.35 * sin(s * 0.45),
    lean: 0.05,
    light: 1.4,
    left: 0.35,
    right: 0.4 + max(sin(s * 7), 0) * max(sin(s * 0.7), 0) * 0.3,
  }),
  cranking: (s) => ({
    nod: 0.08,
    lean: 0.08 + sin(s * 4.4) * 0.08,
    turn: -0.1,
    light: 1.5,
    right: 0.75 + sin(s * 4.4) * 0.5,
    left: 0.75 + sin(s * 4.4) * 0.5,
  }),
  thinking: (s) => ({
    nod: -0.08 + sin(s * 0.6) * 0.08,
    tilt: 0.14 * sin(s * 0.35),
    turn: sin(s * 0.5) * 0.25,
    right: 1.25 + sin(s * 2.2) * 0.05,
    left: 0.05,
    light: 1.3 + sin(s * 3) * 0.4,
  }),
  waving: (s) => ({
    right: 2.35 + sin(s * 7) * 0.35,
    left: 0.1,
    tilt: sin(s * 3.5) * 0.08,
    nod: -0.05,
    hop: abs(sin(s * 3.5)) * 0.08,
    light: 1.8,
  }),
  resting: (s) => ({
    nod: sin(s * 0.7) * 0.03,
    turn: sin(s * 0.45) * 0.3,
    tilt: sin(s * 0.3) * 0.06,
    hop: sin(s * 1.3) * 0.012,
    right: -0.35,
    left: -0.35,
  }),
  sleeping: (s) => ({
    nod: 0.34 + sin(s * 0.9) * 0.05,
    tilt: 0.16,
    light: 0.25,
    right: -0.5,
    left: -0.5,
    hop: sin(s * 0.9) * 0.02,
    lean: 0.08,
  }),
  drooping: (s) => ({
    nod: 0.42 + sin(s * 0.8) * 0.03,
    right: -0.6,
    left: -0.6,
    lean: 0.12,
    light: 0.45,
    hop: -0.03,
  }),
  rolling: (s) => ({
    lean: 0.2,
    nod: -0.08,
    light: 1.2,
    hop: abs(sin(s * 9)) * 0.025,
    right: -0.3 + sin(s * 9) * 0.35,
    left: -0.3 - sin(s * 9) * 0.35,
  }),
  // One hand at the cap, and now and then a nod.
  saluting: (s) => ({
    right: 2.75,
    left: -0.5,
    nod: -0.08 + max(sin(s * 1.7), 0) ** 6 * 0.2,
    hop: 0.03,
    light: 1.8,
  }),
  // The scanner goes up and down with the light.
  scanning: (s) => ({
    right: 0.95 + sin(s * 3.9) * 0.3,
    left: 0.2,
    nod: 0.04 - sin(s * 3.9) * 0.1,
    lean: 0.08,
    light: 1.7,
  }),
  // A hand that says stop. The rest stands still.
  stopping: (s) => ({
    right: 1.62,
    left: -0.5,
    nod: -0.04 + sin(s * 1.1) * 0.02,
    light: 1.8,
  }),
  // Both fists up and down, and stamping, so that the whole street sees it.
  raging: (s) => ({
    right: 1.7 + max(sin(s * 11), 0) * 0.9,
    left: 1.7 + max(sin(s * 11 + 1.6), 0) * 0.9,
    hop: abs(sin(s * 11)) * 0.07,
    lean: 0.2,
    nod: 0.12,
    turn: sin(s * 23) * 0.05,
    light: 2.6 + sin(s * 18) * 0.8,
  }),
  // The same hand, and a head that says no.
  refusing: (s) => ({
    right: 1.55 + sin(s * 2.4) * 0.05,
    left: -0.5,
    turn: sin(s * 5) * 0.22,
    lean: -0.04,
    light: 1.8,
  }),
};

const GESTURES: Record<Emotion, (time: number) => Partial<Pose>> = {
  calm: () => ({}),
  focused: () => ({ nod: 0.04 }),
  curious: (s) => ({ tilt: 0.12, nod: sin(s * 1.3) * 0.04 }),
  confident: (s) => ({ nod: -0.06, hop: abs(sin(s * 1.6)) * 0.012 }),
  doubtful: (s) => ({ tilt: -0.17, turn: sin(s * 1.6) * 0.1 }),
  worried: (s) => ({ nod: 0.08, turn: sin(s * 3) * 0.14 }),
  surprised: (s) => ({ nod: -0.16, right: 0.6, left: 0.6, hop: abs(sin(s * 5)) * 0.06 }),
  happy: (s) => ({
    tilt: sin(s * 4) * 0.12,
    hop: abs(sin(s * 4)) * 0.12,
    right: 1.5 + sin(s * 8) * 0.3,
    left: 1.5 - sin(s * 8) * 0.3,
  }),
  sad: (s) => ({ nod: 0.1, hop: sin(s * 1.2) * 0.01 }),
  annoyed: (s) => ({ nod: 0.07, turn: sin(s * 6) * 0.16, hop: abs(sin(s * 6)) * 0.02 }),
  furious: () => ({}),
  sleepy: () => ({ nod: 0.05 }),
};

export function poseOf(mood: Mood, emotion: Emotion, time: number): Pose {
  const pose: Pose = { ...CALM, ...POSES[mood](time) };
  for (const [key, more] of Object.entries(GESTURES[emotion](time))) {
    pose[key as keyof Pose] += more;
  }
  return pose;
}
