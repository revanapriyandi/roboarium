// The camera goes up to a screen in the world, until it fills the page: that of a phone, a laptop or
// a computer. The words are on the page, and lie exactly on that screen all the way there.
import { type PerspectiveCamera, Quaternion, Vector3 } from 'three';

import type { ScreenPlace } from '../data/nav.ts';
import { pull, springAt } from './spring.ts';

/** A screen in the world, in metres. Turned like a camera that looks straight at it. */
export interface Screen {
  at: Vector3;
  turn: Quaternion;
  wide: number;
  high: number;
}

/** How much of the page it may take. */
const FULL = { wide: 0.94, high: 0.9 };
/** Smaller than this on the page, in points, nobody can read or write on it. */
const LEAST = 300;
const PACE = 4.4;
/** A phone is closer to the eyes than anything else. */
const NEAR = 0.04;

export function createCloseUp(
  camera: PerspectiveCamera,
  canvas: HTMLCanvasElement,
  isCalm: boolean,
  tell: (place: ScreenPlace | null) => void,
) {
  const share = springAt(0);
  let last: Screen | null = null;
  /** Where the camera would be without a screen, and is again in the next picture. */
  const plain = { at: new Vector3(), turn: new Quaternion(), isKept: false };
  const [spot, corner] = [new Vector3(), new Vector3()];

  /** From how far it fills the page, and how large it is there. */
  const fit = ({ wide, high }: Screen): { away: number; wide: number; high: number } => {
    const { clientWidth, clientHeight } = canvas;
    const lens = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const away = Math.max(
      high / (FULL.high * lens),
      wide / (FULL.wide * lens * (clientWidth / clientHeight)),
    );
    const scale = clientHeight / (lens * away);
    return { away, wide: wide * scale, high: high * scale };
  };

  const report = (screen: Screen, isThere: boolean): void => {
    const { clientWidth, clientHeight } = canvas;
    const { wide, high } = fit(screen);
    camera.updateMatrixWorld();
    const corners = [
      [-0.5, 0.5],
      [0.5, 0.5],
      [0.5, -0.5],
      [-0.5, -0.5],
    ].map(([x, y]): [number, number] => {
      corner.set(x! * screen.wide, y! * screen.high, 0).applyQuaternion(screen.turn);
      const { x: right, y: up, z } = corner.add(screen.at).project(camera);
      return z > 1 ? [NaN, NaN] : [((right + 1) / 2) * clientWidth, ((1 - up) / 2) * clientHeight];
    });
    tell(corners.flat().some(Number.isNaN) ? null : { corners, wide, high, isThere });
  };

  return {
    canRead: (screen: Screen): boolean => {
      const { wide, high } = fit(screen);
      return wide >= LEAST && high >= LEAST;
    },
    /** Before the camera moves on. */
    restore: (): void => {
      if (!plain.isKept) return;
      camera.position.copy(plain.at);
      camera.quaternion.copy(plain.turn);
      plain.isKept = false;
    },
    /** After the camera has its place, and before the picture is drawn. */
    tick: (passed: number, screen: Screen | null): void => {
      // Right with the hand that holds it: the words must never slip off the screen.
      last = screen ?? last;
      const done = isCalm ? (share.at = screen ? 1 : 0) : pull(share, screen ? 1 : 0, PACE, passed);
      if (!last || (done < 0.002 && !screen)) {
        last = null;
        return;
      }
      plain.at.copy(camera.position);
      plain.turn.copy(camera.quaternion);
      plain.isKept = true;
      const part = Math.min(done, 1);
      spot.set(0, 0, fit(last).away).applyQuaternion(last.turn).add(last.at);
      camera.position.lerp(spot, part);
      camera.quaternion.slerp(last.turn, part);
      if (camera.near !== NEAR) {
        camera.near = NEAR;
        camera.updateProjectionMatrix();
      }
      if (screen) report(last, part > 0.995);
    },
  };
}
