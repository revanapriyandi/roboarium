// The sky with its stars, the sun or the moon, and the clouds that belong to the weather.
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

import type { Climate } from './climate.ts';
import { dice } from './dice.ts';
import { flashAt } from './flash.ts';
import { createHeaps, type Heap } from './heaps.ts';
import type { Light } from './hours.ts';
import { createVeil } from './veil.ts';
import type { Weather } from './weather.ts';

const FAR = 520;
const DRIFT = 0.004; // radians per second, around the city
/** What clouds make of a blue sky. */
const GREY = { day: '#8d9aa3', night: '#1d2936' };
/** Clouds where the light falls on them, and where it does not. In the rain both are darker. */
const LIT = { day: ['#ffffff', '#a3aeb6'], night: ['#5d7699', '#3a4a5f'] } as const;
const SHADE = { day: ['#93a7ba', '#5a6670'], night: ['#1c2942', '#121b29'] } as const;
const LIGHTNING = '#e6ecff';

/** Sunrise and sunset paint the horizon. */
const GLOW = { day: '#ffb380', night: '#8a5570' };

function createDome({ zenith, horizon, isDark }: Climate) {
  const shape = new SphereGeometry(FAR, 32, 24);
  const { position } = shape.attributes as { position: BufferAttribute };
  const colours = new BufferAttribute(new Float32Array(position.count * 3), 3);
  shape.setAttribute('color', colours);
  const paint = { vertexColors: true, side: BackSide, fog: false, depthWrite: false };
  const mesh = new Mesh(shape, new MeshBasicMaterial({ ...paint, toneMapped: false }));
  mesh.renderOrder = -6;
  const [clear, top] = [new Color(zenith), new Color()];
  const [bottom, colour] = [new Color(), new Color()];
  const [plain, warm] = [new Color(horizon), new Color(isDark ? GLOW.night : GLOW.day)];
  const grey = new Color(isDark ? GREY.night : GREY.day);
  return {
    mesh,
    /** Returns the colour of the horizon, which the fog has as well. */
    paint: (glow: number, clouds: number): Color => {
      bottom.lerpColors(plain, warm, glow * 0.75 * (1 - clouds * 0.8)).lerp(grey, clouds * 0.6);
      top.lerpColors(clear, grey, clouds * 0.8);
      for (let i = 0; i < position.count; i++) {
        const height = Math.max(position.getY(i) / FAR, 0);
        colour.lerpColors(bottom, top, Math.min(height * 1.7, 1) ** 0.75);
        colours.setXYZ(i, colour.r, colour.g, colour.b);
      }
      colours.needsUpdate = true;
      return bottom;
    },
  };
}

/** The sun, or the moon at night. */
function discOf({ isDark }: Climate) {
  const paint = { color: isDark ? '#eef3ff' : '#fff6d8', fog: false, toneMapped: false };
  const disc = new Mesh(
    new SphereGeometry(isDark ? 14 : 20, 24, 16),
    new MeshBasicMaterial({ ...paint, transparent: true, depthWrite: false }),
  );
  disc.renderOrder = -4;
  return disc;
}

function starsOf() {
  const random = dice(77);
  const spots = Array.from({ length: 700 }, () =>
    new Vector3(random() - 0.5, random() * 0.6 + 0.04, random() - 0.5).setLength(FAR * 0.95),
  );
  const paint = { color: '#dfeaff', size: 1.7, sizeAttenuation: false, fog: false };
  const stars = new Points(
    new BufferGeometry().setFromPoints(spots),
    new PointsMaterial({ ...paint, transparent: true, opacity: 0.8 }),
  );
  stars.renderOrder = -5;
  return stars;
}

export function createSky(climate: Climate) {
  const root = new Group();
  const far = new Group();
  const [dome, disc, stars] = [createDome(climate), discOf(climate), starsOf()];
  const [veil, heaps] = [createVeil(FAR * 0.96), createHeaps()];
  const hour = climate.isDark ? 'night' : 'day';
  const [lit, wet] = LIT[hour].map((colour) => new Color(colour)) as [Color, Color];
  const [shade, wetShade] = SHADE[hour].map((colour) => new Color(colour)) as [Color, Color];
  const [bright, dark, heap] = [new Color(), new Color(), new Color()];
  const [roll, giant] = [new Color(), new Color()];
  const [warm, lightning] = [
    new Color(climate.isDark ? GLOW.night : GLOW.day),
    new Color(LIGHTNING),
  ];
  let storm = 0;
  stars.visible = climate.isDark;
  // All of them lie behind the city, and in this order in front of each other.
  veil.mesh.renderOrder = -3;
  const piles = new Group();
  for (const { root: pile, meshes } of Object.values(heaps)) {
    for (const mesh of meshes) mesh.renderOrder = -2;
    piles.add(pile);
  }
  far.add(dome.mesh, disc, stars, veil.mesh);
  root.add(far, piles);
  return {
    root,
    shine: ({ glow, from }: Light, weather: Weather): Color => {
      const { clouds: cover, rain, sheet, haze } = weather;
      disc.position.set(...from).setLength(FAR * 0.92);
      disc.material.opacity = 1 - Math.max(cover, sheet) * 0.95;
      stars.material.opacity = 0.8 * (1 - cover);
      const gloom = Math.min(Math.max(rain * 1.3, weather.storm), 1);
      bright.lerpColors(lit, warm, glow * 0.5 * (1 - gloom)).lerp(wet, gloom);
      dark.lerpColors(shade, warm, glow * 0.22 * (1 - gloom)).lerp(wetShade, gloom);
      veil.show(weather, disc.position, bright, dark);
      storm = weather.storm;
      // Those that pile up have their own shades in the picture. Under a sheet they get less light.
      heap.lerpColors(bright, dark, sheet * 0.3 + gloom * 0.2);
      const opacity = 0.96 - haze * 0.45;
      for (const name of ['cumulus', 'towers'] satisfies Heap[]) {
        heaps[name].show(weather[name], heap, opacity);
      }
      heaps.rolls.show(weather.rolls, roll.lerpColors(bright, dark, 0.38 + gloom * 0.2), opacity);
      // So high that the sun still reaches it, also when it is dark below.
      giant.lerpColors(bright, lit, 0.3);
      heaps.storm.show(weather.storm, giant, 1);
      return dome.paint(glow, cover);
    },
    /** The sky goes along with the visitor, so that nobody ever reaches it. `time` is 0 for calm. */
    tick: (time: number, eye: Vector3): void => {
      far.position.copy(eye);
      piles.rotation.y = time * DRIFT;
      veil.tick(time);
      const flash = time && storm > 0.1 ? flashAt(time) * storm : 0;
      veil.flash(flash);
      for (const { material } of heaps.storm.meshes) {
        material.color.lerpColors(giant, lightning, flash * 0.75);
      }
    },
  };
}
