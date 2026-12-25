// What the camera has to know in every picture.
import type { Vector3 } from 'three';

import type { Screen } from './closeup.ts';
import type { Comfort } from './comfort.ts';
import type { Walls } from './eyes.ts';
import type { Turn } from './look.ts';

/** Whom the camera looks at. */
export interface Company {
  /** The robot that is selected. It stands beside an open panel. */
  robot: Vector3 | null;
  /** The visitor, while walking. */
  visitor: Vector3 | null;
  /** From -1 for left to 1 for right, with the arrow keys. */
  sideways: number;
  look: Turn;
  /** What the camera may not go through. */
  walls: Walls | null;
  comfort: Comfort;
  /** Something covers one side of the picture. */
  hasPanel: boolean;
  /** What the visitor reads on. The camera goes up to it. */
  screen: Screen | null;
  isSitting: boolean;
}
