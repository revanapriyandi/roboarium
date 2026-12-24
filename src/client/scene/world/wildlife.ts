// What flies: birds by day, and fireflies at night.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type Object3D,
  Points,
  PointsMaterial,
  Quaternion,
  Vector3,
} from 'three';

import type { Climate } from './climate.ts';
import { dice } from './dice.ts';
import { LEVEL } from './lots.ts';
import { shineOf } from './shine.ts';

interface Wildlife {
  root: Object3D;
  tick: (time: number) => void;
}

const FLOCKS = [
  { x: 6, z: -26, radius: 34, height: 31, pace: 0.16 },
  { x: -38, z: 22, radius: 26, height: 29, pace: -0.2 },
  { x: 44, z: 30, radius: 42, height: 35, pace: 0.13 },
];
const PER_FLOCK = 7;
const FIREFLIES = 160;

/** Two wings that share a back. Every wing is an instance of its own, so that it can flap. */
function birds(): Wildlife {
  const wing = new BufferGeometry();
  // From the back to the tip, with a bit of the body.
  const corners = [0, 0, 0.42, 0, 0, -0.34, 0.95, 0, -0.12];
  wing.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  const paint = new MeshBasicMaterial({ color: '#3b4852', side: DoubleSide });
  const root = new InstancedMesh(wing, paint, FLOCKS.length * PER_FLOCK * 2);
  root.frustumCulled = false;
  const random = dice(63);
  const members = FLOCKS.flatMap((flock) =>
    Array.from({ length: PER_FLOCK }, (_, i) => ({
      flock,
      // In a loose arrow behind the first one.
      behind: Math.ceil(i / 2) * 0.055 + random() * 0.015,
      aside: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.5,
      beat: 7 + random() * 2,
      phase: random() * 6,
    })),
  );
  const [bird, flap, matrix] = [new Matrix4(), new Matrix4(), new Matrix4()];
  const [at, turn, size, tilt] = [new Vector3(), new Quaternion(), new Vector3(), new Euler()];
  return {
    root,
    tick: (time) => {
      members.forEach(({ flock, behind, aside, beat, phase }, i) => {
        const way = Math.sign(flock.pace);
        const angle = time * flock.pace - behind * way;
        const radius = flock.radius + aside;
        at.set(
          flock.x + Math.cos(angle) * radius,
          flock.height + Math.sin(time * 0.4 + phase) * 0.8,
          flock.z + Math.sin(angle) * radius,
        );
        // Along the circle, and leaning into it.
        turn.setFromEuler(tilt.set(0, way > 0 ? -angle : Math.PI - angle, 0.22 * way, 'YXZ'));
        bird.compose(at, turn, size.setScalar(1));
        // Now and then they only glide.
        const effort = Math.max(Math.sin(time * 0.5 + phase) + 0.6, 0.08);
        const lift = Math.sin(time * beat + phase) * 0.6 * Math.min(effort, 1) + 0.12;
        for (const side of [0, 1]) {
          flap.makeRotationZ(lift);
          if (side) flap.premultiply(matrix.makeScale(-1, 1, 1));
          root.setMatrixAt(i * 2 + side, matrix.multiplyMatrices(bird, flap));
        }
      });
      root.instanceMatrix.needsUpdate = true;
    },
  };
}

function fireflies(): Wildlife {
  const random = dice(91);
  const homes = Array.from(
    { length: FIREFLIES },
    () => new Vector3((random() - 0.5) * 130, LEVEL + 0.5 + random() * 1.8, (random() - 0.5) * 110),
  );
  const shape = new BufferGeometry().setFromPoints(homes);
  const paint = { color: '#d8ff8a', size: 0.6, transparent: true, depthWrite: false };
  const root = new Points(
    shape,
    new PointsMaterial({ ...paint, map: shineOf(1), blending: AdditiveBlending }),
  );
  root.frustumCulled = false;
  const spots = shape.attributes.position as BufferAttribute;
  return {
    root,
    tick: (time) => {
      homes.forEach(({ x, y, z }, i) => {
        // Whoever does not shine right now is under the ground.
        const isOn = Math.sin(time * 1.1 + i * 2.4) > -0.25;
        spots.setXYZ(
          i,
          x + Math.sin(time * 0.31 + i) * 2.2,
          isOn ? y + Math.sin(time * 0.7 + i * 1.7) * 0.4 : -5,
          z + Math.cos(time * 0.27 + i * 1.3) * 2.2,
        );
      });
      spots.needsUpdate = true;
    },
  };
}

export const wildlifeOf = ({ isDark }: Climate): Wildlife => (isDark ? fireflies() : birds());
