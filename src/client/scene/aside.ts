// Moves the picture out of the way of a panel: to the side on a desk, and up on a phone.
import type { PerspectiveCamera } from 'three';

import { ease } from './kit.ts';

/** The same width at which the panel becomes a sheet, in panel.css. */
const NARROW = 720;

export function createAside(camera: PerspectiveCamera, canvas: HTMLCanvasElement, isCalm: boolean) {
  let aside = 0;
  return (isPanelOpen: boolean, passed: number): void => {
    const wish = isPanelOpen ? 1 : 0;
    if (Math.abs(wish - aside) < 0.001 && !isPanelOpen) return camera.clearViewOffset();
    aside += (wish - aside) * (isCalm ? 1 : ease(5, passed));
    const { clientWidth: wide, clientHeight: high } = canvas;
    // Half of what the panel covers.
    const [x, y] = wide < NARROW ? [0, high * 0.27 * aside] : [190 * aside, 0];
    camera.setViewOffset(wide, high, x, y, wide, high);
  };
}
