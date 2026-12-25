// Moving with the keyboard, as in a game: the camera, or the visitor.
import { type Camera, Vector3 } from 'three';

import { ease } from './kit.ts';
import { RUN } from './walker.ts';

const KEYS: Record<string, [right: number, ahead: number, up?: number]> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
  KeyE: [0, 0, 1],
  PageUp: [0, 0, 1],
  KeyQ: [0, 0, -1],
  PageDown: [0, 0, -1],
};
/** Going up and down is slower than going far, or every floor would be gone too soon. */
const LIFTING = 9; // metres per second
/** Places where the same keys write, choose or scroll. */
export const BUSY = 'input, textarea, dialog, [role=listbox], .panel, .crew';
/** Before the curtain opens nobody sees what a key would do in the city. */
export const isBehindCurtain = (): boolean =>
  document.querySelector('.entrance:not([data-phase="open"])') !== null;
const UP = new Vector3(0, 1, 0);

/** `canLift` is false for a visitor who walks, and takes the lift instead. */
export function createRoam(camera: Camera, canLift: () => boolean, onStart: () => void) {
  const held = new Set<string>();
  const [ahead, right, wish, speed] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let isFast = false;
  /** From a thumb on the page: to the right, and ahead. */
  const stick = { right: 0, ahead: 0 };
  /** Up or down, from a button on the page. */
  let pushed = 0;

  const onDown = (event: KeyboardEvent): void => {
    isFast = event.shiftKey;
    if (!(event.code in KEYS) || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isBehindCurtain()) return;
    if (event.target instanceof Element && event.target.closest(BUSY)) return;
    if (KEYS[event.code]![2] && !canLift()) return;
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

  const isTurning = (key: string): boolean =>
    !canLift() && (key === 'ArrowLeft' || key === 'ArrowRight');

  return {
    steer: (toRight: number, forward: number): void => {
      if (!stick.right && !stick.ahead) onStart();
      [stick.right, stick.ahead] = [toRight, forward];
    },
    push: (way: number): void => {
      if (way) onStart();
      pushed = way;
    },
    /** The speed that the keys ask for, as seen by the camera. `pace` is that of one key. */
    tick: (passed: number, pace: number): Vector3 => {
      camera.getWorldDirection(ahead).setY(0).normalize();
      right.crossVectors(ahead, UP);
      wish.set(0, 0, 0);
      for (const key of held) {
        // On foot these two turn the head, for those who cannot use a mouse.
        if (isTurning(key)) continue;
        const [sideways, forward] = KEYS[key]!;
        wish.addScaledVector(right, sideways).addScaledVector(ahead, forward);
      }
      wish.normalize();
      wish.addScaledVector(right, stick.right).addScaledVector(ahead, stick.ahead);
      // All the way with the thumb is a run.
      const isPushed = Math.hypot(stick.right, stick.ahead) > 0.95;
      wish.clampLength(0, 1).multiplyScalar(pace * (isFast || isPushed ? RUN : 1));
      const up = canLift() ? [...held].reduce((sum, key) => sum + (KEYS[key]![2] ?? 0), pushed) : 0;
      wish.y = Math.sign(up) * LIFTING * (isFast ? 2 : 1);
      // Legs answer sooner than a camera in the air, but nobody has their full pace at once.
      return speed.lerp(wish, ease(canLift() ? 6 : 13, passed));
    },
    /** From -1 for left to 1 for right, for a head that turns. */
    sideways: (): number =>
      [...held].filter(isTurning).reduce((sum, key) => sum + KEYS[key]![0], 0),
    dispose: (): void => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
