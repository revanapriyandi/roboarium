// Moving with the keyboard, as in a game: the camera, or the visitor.
import { type Camera, Vector3 } from 'three';

import { ease } from './kit.ts';

const KEYS: Record<string, [right: number, ahead: number]> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};
/** Places where the same keys write, choose or scroll. */
export const BUSY = 'input, textarea, select, dialog, .panel, .crew';
const UP = new Vector3(0, 1, 0);

export function createRoam(camera: Camera, onStart: () => void) {
  const held = new Set<string>();
  const [ahead, right, wish, speed] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let isFast = false;

  const onDown = (event: KeyboardEvent): void => {
    isFast = event.shiftKey;
    if (!(event.code in KEYS) || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest(BUSY)) return;
    event.preventDefault();
    if (!held.size) onStart();
    held.add(event.code);
  };
  const onUp = (event: KeyboardEvent): void => {
    isFast = event.shiftKey;
    held.delete(event.code);
  };
  const onBlur = (): void => held.clear();
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);

  return {
    /** The speed that the keys ask for, as seen by the camera. `pace` is that of one key. */
    tick: (passed: number, pace: number): Vector3 => {
      camera.getWorldDirection(ahead).setY(0).normalize();
      right.crossVectors(ahead, UP);
      wish.set(0, 0, 0);
      for (const key of held) {
        const [sideways, forward] = KEYS[key]!;
        wish.addScaledVector(right, sideways).addScaledVector(ahead, forward);
      }
      wish.normalize().multiplyScalar(pace * (isFast ? 2 : 1));
      return speed.lerp(wish, ease(9, passed));
    },
    /** From -1 for left to 1 for right. */
    sideways: (): number => Math.sign([...held].reduce((sum, key) => sum + KEYS[key]![0], 0)),
    dispose: (): void => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
