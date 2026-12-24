import { type BufferGeometry, Group, Mesh, type MeshStandardMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Melts furniture that never moves into one mesh per paint. A shelf has hundreds of books, and
 * every single one would otherwise be drawn on its own, for every project.
 */
export function bake(source: Group): Group {
  source.updateMatrixWorld(true);
  const byPaint = new Map<MeshStandardMaterial, BufferGeometry[]>();
  source.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    const { geometry, material, matrixWorld } = one as Mesh<BufferGeometry, MeshStandardMaterial>;
    const shape = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    byPaint.set(material, [...(byPaint.get(material) ?? []), shape.applyMatrix4(matrixWorld)]);
    geometry.dispose();
  });
  const root = new Group();
  for (const [paint, shapes] of byPaint) {
    const mesh = new Mesh(mergeGeometries(shapes), paint);
    [mesh.castShadow, mesh.receiveShadow] = [!paint.transparent, true];
    root.add(mesh);
    for (const shape of shapes) shape.dispose();
  }
  return root;
}
