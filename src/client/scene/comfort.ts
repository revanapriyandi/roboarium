// How the visitor likes to move. Nothing sways and nothing turns fast unless they ask for it.
import { type Graphics, GRAPHICS } from './quality.ts';

export interface Comfort {
  /** Times the usual pace, on foot and in the air. */
  speed: number;
  /** Times the usual turn for the same way of the mouse. */
  mouse: number;
  /** How much of the world is in the picture, in degrees from top to bottom. */
  lens: number;
  /** Metres from the visitor to the camera behind them. */
  back: number;
  /** Of all sounds, from 0 to 1. */
  volume: number;
  isInverted: boolean;
  /** The picture goes up and down with every step. */
  hasBob: boolean;
  graphics: Graphics;
}

export const USUAL: Comfort = {
  speed: 1,
  mouse: 1,
  lens: 60,
  back: 3.2,
  volume: 0.6,
  isInverted: false,
  hasBob: false,
  graphics: 'auto',
};

export const LIMITS = {
  speed: { min: 0.5, max: 2, step: 0.1 },
  mouse: { min: 0.2, max: 2.5, step: 0.1 },
  lens: { min: 45, max: 85, step: 1 },
  back: { min: 1.6, max: 5.5, step: 0.1 },
  volume: { min: 0, max: 1, step: 0.05 },
} as const;

const PLACE = 'roboarium-comfort';

/** Whatever was written there, only usable values come out. */
export function toComfort(value: unknown): Comfort {
  const given = (value ?? {}) as Partial<Comfort>;
  const comfort = { ...USUAL };
  for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    const [number, { min, max }] = [given[key], LIMITS[key]];
    if (typeof number === 'number' && Number.isFinite(number)) {
      comfort[key] = Math.min(Math.max(number, min), max);
    }
  }
  comfort.isInverted = given.isInverted === true;
  comfort.hasBob = given.hasBob === true;
  comfort.graphics = GRAPHICS.find((one) => one === given.graphics) ?? USUAL.graphics;
  return comfort;
}

export function readComfort(): Comfort {
  try {
    return toComfort(JSON.parse(localStorage.getItem(PLACE) ?? 'null'));
  } catch {
    return USUAL;
  }
}

export function keepComfort(comfort: Comfort): void {
  try {
    localStorage.setItem(PLACE, JSON.stringify(comfort));
  } catch {
    // Without storage it lasts until the page is closed.
  }
}
