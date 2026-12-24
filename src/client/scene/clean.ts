import { Line, type Material, Mesh, type Object3D, Points } from 'three';

type Picture = { dispose: () => void } | null;
type Painted = Material & { map?: Picture; emissiveMap?: Picture; normalMap?: Picture };

/** Gives the memory of the graphics card back. */
export function clean(root: Object3D): void {
  root.traverse((one) => {
    const isDrawn = one instanceof Mesh || one instanceof Points || one instanceof Line;
    if (!isDrawn) return;
    const { geometry, material } = one as Mesh;
    geometry.dispose();
    for (const each of [material].flat() as Painted[]) {
      each.map?.dispose();
      each.emissiveMap?.dispose();
      each.normalMap?.dispose();
      each.dispose();
    }
  });
}
