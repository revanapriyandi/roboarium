// Rain over a workshop where something goes wrong. It can be seen from far away.
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Alert } from '../../shared/types.ts';
import { ease } from './kit.ts';
import type { Palette } from './palette.ts';
import { dice } from './world/dice.ts';

const TROUBLE: Alert['type'][] = ['conflict', 'loop', 'limit'];
const DROPS = 130;
const HIGH = 9.5;
const FALL = 13; // metres per second
const LONG = 0.42;

export const isTrouble = (type: Alert['type']): boolean => TROUBLE.includes(type);

function cloudOf(isDark: boolean): Mesh {
  const random = dice(23);
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const size = 1.3 + random() * 1.1;
    return new IcosahedronGeometry(1, 1)
      .scale(size * 1.35, size * 0.62, size)
      .translate((i - 4) * 1.55, random() * 0.7, (random() - 0.5) * 2.2);
  });
  const colour = isDark ? '#53657c' : '#8b99a6';
  const paint = new MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true });
  return new Mesh(mergeGeometries(puffs), paint);
}

export function createStorm({ isDark }: Palette) {
  const random = dice(57);
  const drops = Array.from({ length: DROPS }, () => ({
    x: (random() - 0.5) * 15,
    y: random() * HIGH,
    z: -6.5 + random() * 9,
  }));
  const shape = new BufferGeometry();
  const ends = new BufferAttribute(new Float32Array(DROPS * 6), 3);
  shape.setAttribute('position', ends);
  const paint = new LineBasicMaterial({
    color: isDark ? '#9cc4ea' : '#4f86ad',
    transparent: true,
    opacity: 0,
  });
  const rain = new LineSegments(shape, paint);
  rain.frustumCulled = false;
  const cloud = cloudOf(isDark);
  // Above the back wall, so that it hides nobody.
  cloud.position.set(0, HIGH + 0.6, -5.5);
  const root = new Group();
  root.add(cloud, rain);
  root.visible = false;
  let isOn = false;
  let share = 0;

  return {
    root,
    show: (isTroubled: boolean): void => {
      isOn = isTroubled;
    },
    /** `time` stands still for visitors who want less motion. */
    tick: (time: number, passed: number): void => {
      share += ((isOn ? 1 : 0) - share) * ease(1.6, passed);
      root.visible = share > 0.02;
      if (!root.visible) return;
      cloud.scale.setScalar(share);
      cloud.position.x = Math.sin(time * 0.25) * 0.8;
      paint.opacity = share * 0.55;
      drops.forEach(({ x, y, z }, i) => {
        const height = (((y - time * FALL) % HIGH) + HIGH) % HIGH;
        ends.setXYZ(i * 2, x, height, z);
        ends.setXYZ(i * 2 + 1, x, Math.min(height + LONG, HIGH), z);
      });
      ends.needsUpdate = true;
    },
  };
}
