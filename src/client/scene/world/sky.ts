// Sky, stars, and clouds that drift over the land.
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

import type { Climate } from './climate.ts';
import { dice } from './dice.ts';
import type { Light } from './hours.ts';
import type { Weather } from './weather.ts';

const FAR = 520;
const DRIFT = 0.004; // radians per second, around the city
/** Clouds stay outside of the city, or they would hide it from a camera high above. */
const [NEAR, REACH] = [135, 310];
const CLOUDS = 30;
const PUFFS = 5;
/** What rain makes of white clouds and a blue sky. */
const GREY = { day: '#8d9aa3', night: '#1d2936' };
const HEAVY = { day: '#7a868f', night: '#2c3a49' };

/** Sunrise and sunset paint the horizon. */
const GLOW = { day: '#ffb380', night: '#8a5570' };

function createDome({ zenith, horizon, isDark }: Climate) {
  const shape = new SphereGeometry(FAR, 32, 24);
  const { position } = shape.attributes as { position: BufferAttribute };
  const colours = new BufferAttribute(new Float32Array(position.count * 3), 3);
  shape.setAttribute('color', colours);
  const paint = { vertexColors: true, side: BackSide, fog: false, depthWrite: false };
  const mesh = new Mesh(shape, new MeshBasicMaterial({ ...paint, toneMapped: false }));
  mesh.renderOrder = -2;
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
  disc.renderOrder = -1;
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
  stars.renderOrder = -1;
  return stars;
}

function cloudsOf({ cloud, isDark }: Climate) {
  const random = dice(41);
  const paint = { color: cloud, roughness: 1, flatShading: true, fog: false };
  const lit = isDark ? {} : { emissive: cloud, emissiveIntensity: 0.35 };
  const puffs = new InstancedMesh(
    new IcosahedronGeometry(1, 1),
    new MeshStandardMaterial({ ...paint, ...lit }),
    CLOUDS * PUFFS,
  );
  const matrix = new Matrix4();
  for (let i = 0; i < CLOUDS; i++) {
    // The golden angle: the first few already stand all around, however many there are.
    const [angle, away] = [i * 2.4, NEAR + random() * (REACH - NEAR)];
    const middle = new Vector3(Math.cos(angle) * away, 62 + random() * 40, Math.sin(angle) * away);
    for (let k = 0; k < PUFFS; k++) {
      const size = 5 + random() * 7;
      matrix.makeScale(size * 1.5, size * 0.55, size);
      matrix.setPosition(middle.x + (k - 2) * 7, middle.y + random() * 2, middle.z + random() * 8);
      puffs.setMatrixAt(i * PUFFS + k, matrix);
    }
  }
  puffs.frustumCulled = false;
  return puffs;
}

export function createSky(climate: Climate) {
  const root = new Group();
  const far = new Group();
  const clouds = cloudsOf(climate);
  const [dome, disc, stars] = [createDome(climate), discOf(climate), starsOf()];
  const [white, heavy] = [climate.cloud, climate.isDark ? HEAVY.night : HEAVY.day].map(
    (colour) => new Color(colour),
  ) as [Color, Color];
  stars.visible = climate.isDark;
  far.add(dome.mesh, disc, stars);
  root.add(far, clouds);
  return {
    root,
    shine: ({ glow, from }: Light, { clouds: cover, rain }: Weather): Color => {
      disc.position.set(...from).setLength(FAR * 0.92);
      disc.material.opacity = 1 - cover;
      stars.material.opacity = 0.8 * (1 - cover);
      clouds.count = Math.round(6 + cover * (CLOUDS - 6)) * PUFFS;
      clouds.material.color.lerpColors(white, heavy, Math.max(rain, cover * 0.45));
      clouds.material.emissiveIntensity = climate.isDark ? 0 : 0.35 * (1 - cover * 0.7);
      return dome.paint(glow, cover);
    },
    /** The sky goes along with the visitor, so that nobody ever reaches it. */
    tick: (time: number, eye: Vector3): void => {
      far.position.copy(eye);
      clouds.rotation.y = time * DRIFT;
    },
  };
}
