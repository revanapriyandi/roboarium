import type { Camera, Object3D, Scene, WebGLRenderer } from 'three';

/**
 * Draws everything once, also what is hidden or out of sight. Otherwise the graphics card would
 * prepare it in the moment in which somebody goes there, and the picture would stand still.
 */
export function warmUp(renderer: WebGLRenderer, scene: Scene, camera: Camera): void {
  const changed: [one: Object3D, visible: boolean, culled: boolean][] = [];
  scene.traverse((one) => {
    changed.push([one, one.visible, one.frustumCulled]);
    [one.visible, one.frustumCulled] = [true, false];
  });
  renderer.setScissorTest(true);
  renderer.setScissor(0, 0, 1, 1);
  renderer.render(scene, camera);
  renderer.setScissorTest(false);
  for (const [one, visible, culled] of changed) {
    [one.visible, one.frustumCulled] = [visible, culled];
  }
}
