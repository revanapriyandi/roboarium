// The camera in the air moves as in Blender: the middle button turns it around what it looks at,
// with Shift it slides along, and with Ctrl it comes closer. Without a middle button, the left one
// or a finger turns it as well.
import { MOUSE, type PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { EDGE } from './world/lots.ts';

export const FARTHEST = 135;
export const CLOSEST = 4;
/** In radians from straight down. Below the ground there is nothing to see. */
export const TILT = { top: 0.01, side: 1.5 };
/** How much a drag with Ctrl brings the camera closer. Two fingers do it one to one. */
const PULL = { mouse: 14, touch: 1 };
const LOW = 0.4;
/** What lies further away than this, for the distance of the camera, is no goal for the wheel. */
const REACH = 3;

const clamp = (value: number, least: number, most: number): number =>
  Math.min(Math.max(value, least), most);

/** `onStart` hears about every touch, and `onSlide` when the camera leaves whom it follows. */
export function createAir(
  camera: PerspectiveCamera,
  canvas: HTMLCanvasElement,
  isCalm: boolean,
  { onStart, onSlide }: { onStart: () => void; onSlide: () => void },
) {
  const controls = new OrbitControls(camera, canvas);
  const { target } = controls;
  // The right button belongs to look.ts.
  controls.mouseButtons.RIGHT = null;
  controls.enableDamping = !isCalm;
  controls.dampingFactor = 0.09;
  controls.maxDistance = FARTHEST;
  controls.minDistance = CLOSEST;
  controls.minPolarAngle = TILT.top;
  controls.maxPolarAngle = TILT.side;
  controls.addEventListener('start', onStart);

  const onDown = (event: PointerEvent): void => {
    const { pointerType, button, ctrlKey, shiftKey } = event;
    controls.zoomSpeed = pointerType === 'mouse' ? PULL.mouse : PULL.touch;
    controls.mouseButtons.MIDDLE = ctrlKey ? MOUSE.DOLLY : MOUSE.ROTATE;
    if (controls.enabled && shiftKey && button < 2) onSlide();
  };
  /** Windows would scroll by itself while the middle button is held. */
  const onPress = (event: MouseEvent): void => {
    if (event.button === 1) event.preventDefault();
  };
  // Before the controls hear of it.
  canvas.addEventListener('pointerdown', onDown, { capture: true });
  canvas.addEventListener('mousedown', onPress);

  const [ahead, spot, ray] = [new Vector3(), new Vector3(), new Raycaster()];
  const floor = new Plane(new Vector3(0, 1, 0));

  return {
    controls,
    target,
    /** Keeps what the camera looks at inside of the city. */
    hold: (ceiling: number): void => {
      target.set(
        clamp(target.x, -EDGE, EDGE),
        clamp(target.y, LOW, ceiling),
        clamp(target.z, -EDGE, EDGE),
      );
    },
    update: (ceiling: number): void => {
      controls.update();
      const lost = target.y - clamp(target.y, LOW, ceiling);
      if (!lost) return;
      // What can go no further up or down goes along the ground instead. So the picture stays under
      // the hand that slides it.
      camera.getWorldDirection(ahead);
      const steep = Math.max(-ahead.y, 0.1);
      const along = Math.min(Math.hypot(ahead.x, ahead.z) / steep, 4) * lost;
      ahead.setY(0).normalize().multiplyScalar(along).setY(-lost);
      target.add(ahead);
      camera.position.add(ahead);
    },
    /** What lies under this point of the page, as high as what the camera looks at. */
    under: (x: number, y: number): Vector3 => {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      const at = new Vector2(((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2);
      ray.setFromCamera(at, camera);
      const most = camera.position.distanceTo(target) * REACH;
      floor.constant = -target.y;
      const hit = ray.ray.intersectPlane(floor, spot);
      if (hit && hit.distanceTo(camera.position) < most) return hit.clone();
      // Towards the horizon: as far away as what it looks at.
      camera.getWorldDirection(ahead);
      const facing = new Plane().setFromNormalAndCoplanarPoint(ahead, target);
      return ray.ray.intersectPlane(facing, spot)?.clone() ?? target.clone();
    },
    dispose: (): void => {
      canvas.removeEventListener('pointerdown', onDown, { capture: true });
      canvas.removeEventListener('mousedown', onPress);
      controls.dispose();
    },
  };
}
