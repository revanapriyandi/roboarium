// What people say with their hands.
import type { Emote } from '../../shared/city.ts';
import type { IconName } from '../ui/icon-shapes.ts';
import type { Bend } from './life.ts';

const { abs, sin } = Math;

interface Move {
  /** Also stands above the head, so that it can be read from afar. */
  icon: IconName;
  seconds: number;
  /** Forward, around the spine to the left, and to the left side. See life.ts. */
  bends: (time: number) => Bend[];
}

export const MOVES: Record<Emote, Move> = {
  wave: {
    icon: 'wave',
    seconds: 2.6,
    bends: (s) => [
      ['Bip01_R_UpperArm', 0.25, 0, -1.75],
      ['Bip01_R_Forearm', 0.2, 0, -0.85 + sin(s * 9.5) * 0.5],
      ['Bip01_Head', 0, 0.05, sin(s * 3) * 0.06],
    ],
  },
  cheer: {
    icon: 'star',
    seconds: 2.6,
    bends: (s) => [
      ['Bip01_L_UpperArm', 0.2, 0, 2.35 + sin(s * 11) * 0.16],
      ['Bip01_R_UpperArm', 0.2, 0, -2.35 - sin(s * 11) * 0.16],
      ['Bip01_L_Forearm', 0.25],
      ['Bip01_R_Forearm', 0.25],
      ['Bip01_Head', -0.22],
      ['Bip01_Spine2', -0.1],
    ],
  },
  clap: {
    icon: 'thumb',
    seconds: 2.8,
    bends: (s) => {
      const apart = abs(sin(s * 9)) * 0.42;
      return [
        ['Bip01_L_UpperArm', 0.75, 0, 0.12],
        ['Bip01_R_UpperArm', 0.75, 0, -0.12],
        ['Bip01_L_Forearm', 0.85, -0.72 + apart],
        ['Bip01_R_Forearm', 0.85, 0.72 - apart],
        ['Bip01_Head', 0.08 + sin(s * 4) * 0.05],
      ];
    },
  },
  laugh: {
    icon: 'laugh',
    seconds: 2.8,
    bends: (s) => {
      const shake = sin(s * 15) * 0.045;
      return [
        ['Bip01_Spine1', -0.1 + shake],
        ['Bip01_Spine2', -0.1 + shake],
        ['Bip01_Head', -0.24 + shake * 1.5],
        ['Bip01_L_UpperArm', 0.3, 0, 0.12],
        ['Bip01_R_UpperArm', 0.3, 0, -0.12],
        ['Bip01_L_Forearm', 1.15, -0.8],
        ['Bip01_R_Forearm', 1.15, 0.8],
      ];
    },
  },
  dance: {
    icon: 'music',
    seconds: 7,
    bends: (s) => {
      const [beat, half] = [sin(s * 6), sin(s * 3)];
      return [
        ['Bip01_Pelvis', 0, beat * 0.22],
        ['Bip01_Spine1', 0, -beat * 0.3, half * 0.1],
        ['Bip01_Head', abs(beat) * 0.12, half * 0.2],
        ['Bip01_L_UpperArm', 0.55 + beat * 0.45, 0, 0.75],
        ['Bip01_R_UpperArm', 0.55 - beat * 0.45, 0, -0.75],
        ['Bip01_L_Forearm', 1.15],
        ['Bip01_R_Forearm', 1.15],
        ['Bip01_L_Thigh', 0.16 + beat * 0.16],
        ['Bip01_R_Thigh', 0.16 - beat * 0.16],
        ['Bip01_L_Calf', -0.32 - beat * 0.3],
        ['Bip01_R_Calf', -0.32 + beat * 0.3],
      ];
    },
  },
  shake: {
    icon: 'shake',
    seconds: 2.4,
    bends: (s) => [
      ['Bip01_R_UpperArm', 0.62 + sin(s * 10) * 0.08, 0.12],
      ['Bip01_R_Forearm', 0.62 + sin(s * 10) * 0.16, 0.15],
      ['Bip01_Spine1', 0.08],
      ['Bip01_Head', 0.1],
    ],
  },
};

/** From 0 up to 1 and back, soft at both ends, over the whole of an emote. */
export function shareOf(name: Emote, since: number): number {
  const edge = Math.min(since / 0.3, (MOVES[name].seconds - since) / 0.35, 1);
  return edge <= 0 ? 0 : edge * edge * (3 - 2 * edge);
}
