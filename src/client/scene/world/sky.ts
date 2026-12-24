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

const FAR = 520;
const DRIFT = 1.1; // metres per second
const REACH = 260;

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
  const [top, bottom, colour] = [new Color(zenith), new Color(), new Color()];
  const [plain, warm] = [new Color(horizon), new Color(isDark ? GLOW.night : GLOW.day)];
  return {
    mesh,
    /** Returns the colour of the horizon, which the fog has as well. */
    paint: (glow: number): Color => {
      bottom.lerpColors(plain, warm, glow * 0.75);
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
function discOf({ isDark }: Climate): Mesh {
  const paint = { color: isDark ? '#eef3ff' : '#fff6d8', fog: false, toneMapped: false };
  const disc = new Mesh(
    new SphereGeometry(isDark ? 14 : 20, 24, 16),
    new MeshBasicMaterial({ ...paint, depthWrite: false }),
  );
  disc.renderOrder = -1;
  return disc;
}

function starsOf(): Points {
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

function cloudsOf({ cloud, isDark }: Climate): InstancedMesh {
  const random = dice(41);
  const paint = { color: cloud, roughness: 1, flatShading: true, fog: false };
  const lit = isDark ? {} : { emissive: cloud, emissiveIntensity: 0.35 };
  const puffs = new InstancedMesh(
    new IcosahedronGeometry(1, 1),
    new MeshStandardMaterial({ ...paint, ...lit }),
    16 * 5,
  );
  const matrix = new Matrix4();
  for (let i = 0; i < puffs.count; i += 5) {
    const middle = new Vector3(
      (random() - 0.5) * 2 * REACH,
      62 + random() * 34,
      -40 - random() * REACH,
    );
    for (let k = 0; k < 5; k++) {
      const size = 5 + random() * 7;
      matrix.makeScale(size * 1.5, size * 0.55, size);
      matrix.setPosition(middle.x + (k - 2) * 7, middle.y + random() * 2, middle.z + random() * 8);
      puffs.setMatrixAt(i + k, matrix);
    }
  }
  puffs.frustumCulled = false;
  return puffs;
}

export function createSky(climate: Climate) {
  const root = new Group();
  const far = new Group();
  const clouds = cloudsOf(climate);
  const [dome, disc] = [createDome(climate), discOf(climate)];
  far.add(dome.mesh, disc, ...(climate.isDark ? [starsOf()] : []));
  root.add(far, clouds);
  return {
    root,
    shine: ({ glow, from }: Light): Color => {
      disc.position.set(...from).setLength(FAR * 0.92);
      return dome.paint(glow);
    },
    /** The sky goes along with the visitor, so that nobody ever reaches it. */
    tick: (time: number, eye: Vector3): void => {
      far.position.copy(eye);
      clouds.position.x = ((time * DRIFT + REACH) % (2 * REACH)) - REACH;
    },
  };
}
