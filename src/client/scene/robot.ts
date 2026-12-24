// How a robot moves. It glides from every pose to the next.
import { Color, type Group } from 'three';

import { assemble, type Held } from './body.ts';
import type { Emotion } from './face.ts';
import { createHalo } from './halo.ts';
import { ease } from './kit.ts';
import type { Look } from './looks.ts';
import { CALM, type Mood, type Pose, poseOf } from './poses.ts';

const RED = new Color('#ff2a1f');
const REST = -0.72; // of an arm that hangs in front of the body

export interface Act {
  mood: Mood;
  emotion: Emotion;
  /** Metres per second, for the wheel. */
  speed: number;
  /** The mouse is on it: it looks up. */
  isNoticed: boolean;
}

export interface Robot {
  root: Group;
  look: Look;
  tick: (time: number, passed: number, act: Act) => void;
}

const HELD: Partial<Record<Mood, Held>> = { reading: 'book', checking: 'board' };

export function createRobot(look: Look, offset: number): Robot {
  const { root, head, arms, wheel, held, face, paint } = assemble(look);
  const now: Pose = { ...CALM, light: 0 };
  const own = paint.glow.color.clone();
  let heat = 0;
  const size = { book: 0, board: 0 };
  const halo = createHalo(look.accent);
  root.add(halo.root);

  return {
    root,
    look,
    tick: (time, passed, { mood, emotion, speed, isNoticed }) => {
      const s = time + offset;
      const wish = poseOf(mood, isNoticed && emotion === 'calm' ? 'curious' : emotion, s);
      if (isNoticed) wish.nod -= 0.2;
      const share = ease(7, passed);
      for (const key of Object.keys(now) as (keyof Pose)[]) {
        now[key] += (wish[key] - now[key]) * share;
      }
      head.rotation.set(now.nod, now.turn, now.tilt);
      arms[0].rotation.set(REST - now.right, 0, now.right * 0.22);
      arms[1].rotation.set(REST - now.left, 0, -now.left * 0.22);
      root.rotation.x = now.lean;
      root.position.y = now.hop;
      wheel.rotation.x += (speed * passed) / 0.2;
      for (const name of ['book', 'board'] as const) {
        size[name] += ((HELD[mood] === name ? 1 : 0) - size[name]) * share;
        held[name].visible = size[name] > 0.02;
        held[name].scale.setScalar(Math.max(size[name], 0.001));
      }
      halo.tick(s, passed, mood === 'thinking');
      face.tick(s, passed, emotion, mood === 'waving' ? 0.7 : 0);
      paint.glow.emissiveIntensity = Math.max(now.light, 0.2);
      // Eyes that turn red need no words.
      heat += ((emotion === 'furious' ? 1 : 0) - heat) * share;
      if (heat > 0.01) paint.glow.color.copy(paint.glow.emissive.lerpColors(own, RED, heat));
    },
  };
}
