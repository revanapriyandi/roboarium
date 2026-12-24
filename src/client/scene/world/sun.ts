// Light for the whole land. Shadows are only drawn around the visitor.
import { Color, DirectionalLight, Group, HemisphereLight, Vector3 } from 'three';

import type { Climate } from './climate.ts';
import type { Light } from './hours.ts';
import type { Weather } from './weather.ts';

const REACH = 34;

export function createSun({ isDark }: Climate) {
  const sky = isDark
    ? new HemisphereLight('#9dbbe6', '#4a5c58', 2.8)
    : new HemisphereLight('#ffffff', '#a9b8ae', 2);
  const bright = sky.intensity;
  const [plain, warm] = [new Color(isDark ? '#cfdcff' : '#fff0d2'), new Color('#ffa566')];
  const strength = isDark ? 1.9 : 2.8;
  const from = new Vector3();
  const sun = new DirectionalLight(plain, strength);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3;
  sun.shadow.normalBias = 0.05;
  const reach = { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 110 };
  Object.assign(sun.shadow.camera, reach);
  const root = new Group();
  root.add(sky, sun, sun.target);
  return {
    root,
    shine: (light: Light, { clouds }: Weather): void => {
      from.set(...light.from);
      // The moon stays cool, also in the glow of the evening.
      sun.color.lerpColors(plain, warm, light.glow * (isDark ? 0.2 : 0.75));
      // Under clouds there is less light, and it comes from everywhere.
      sun.intensity = strength * (1 - light.glow * 0.2) * (1 - clouds * 0.6);
      sky.intensity = bright * (1 - clouds * 0.12);
    },
    /** The size of the shadow map, or nothing for no shadows. */
    sharpen: (size: number): void => {
      if (sun.castShadow !== size > 0) sun.castShadow = size > 0;
      if (!size || sun.shadow.mapSize.x === size) return;
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    },
    tick: (subject: Vector3): void => {
      // In whole steps. Otherwise the edges of all shadows crawl while the visitor moves.
      const [x, z] = [Math.round(subject.x / 4) * 4, Math.round(subject.z / 4) * 4];
      sun.target.position.set(x, Math.round(subject.y / 4) * 4, z);
      sun.position.copy(sun.target.position).add(from);
    },
  };
}
