// Between the page and the camera in the scene: the gizmo, and the bubble next to a robot. The
// camera turns in every picture, so this goes past React.
import type { Side } from '../scene/sides.ts';

export interface AirCamera {
  /** By points of the page, as with a mouse. */
  orbit: (right: number, down: number) => void;
  slide: (right: number, down: number) => void;
  /** Closer above zero. */
  zoom: (way: number) => void;
  lookFrom: (side: Side) => void;
  /** To the right and up, in radians. */
  step: (right: number, up: number) => void;
  /** Back to the robot that is selected, or else to the floor that is open. */
  focus: () => void;
}

/** Where a screen of the world is on the page. */
export interface ScreenPlace {
  /** From the top left on, in the order of a clock, in points of the page. */
  corners: [x: number, y: number][];
  /** How large it is when the camera has arrived. */
  wide: number;
  high: number;
  isThere: boolean;
}

export interface Nav {
  /** Null as long as there is no scene. */
  camera: AirCamera | null;
  /** Hears where the camera is: around, and down from above. */
  onTurn: ((from: { theta: number; phi: number }) => void) | null;
  /** Hears where on the page the robot is that the visitor talks to. */
  onTalk: ((x: number, y: number) => void) | null;
  /** Hears where the screen is that the camera goes to. Null while it cannot be seen. */
  onScreen: ((place: ScreenPlace | null) => void) | null;
}

export const nav: Nav = { camera: null, onTurn: null, onTalk: null, onScreen: null };
