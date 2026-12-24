// The ring under a robot fills up with its list of things to do.
import { DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';

import { ease } from './kit.ts';

export interface Ring {
  mesh: Group;
  show: (done: number, total: number) => void;
  tick: (passed: number, isNoticed: boolean) => void;
}

const arc = (share: number): RingGeometry =>
  new RingGeometry(0.62, 0.74, 48, 1, Math.PI / 2, -Math.PI * 2 * Math.max(share, 0.001));

export function createRing(): Ring {
  const flat = { transparent: true, side: DoubleSide, depthWrite: false };
  const base = new Mesh(
    arc(1),
    new MeshBasicMaterial({ ...flat, color: '#000000', opacity: 0.16 }),
  );
  const fill = new Mesh(
    arc(0),
    new MeshBasicMaterial({ ...flat, color: '#25c26e', opacity: 0.95 }),
  );
  fill.position.z = 0.004;
  const mesh = new Group();
  mesh.add(base, fill);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  let [now, wish, size] = [0, 0, 1];
  return {
    mesh,
    show: (done, total) => {
      wish = total ? done / total : 0;
      fill.visible = total > 0;
    },
    tick: (passed, isNoticed) => {
      size += ((isNoticed ? 1.18 : 1) - size) * ease(12, passed);
      mesh.scale.setScalar(size);
      if (Math.abs(wish - now) < 0.002) return;
      now += (wish - now) * ease(4, passed);
      fill.geometry.dispose();
      fill.geometry = arc(now);
    },
  };
}
