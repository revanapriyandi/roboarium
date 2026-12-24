// What people in the same city see of each other: where they stand on the street, and what they do.
// Whoever is in a building is at home, and nobody else learns anything about it.

export interface Place {
  id: string;
  /** What stands on the building. Null when nobody gave it a name. */
  name: string | null;
}

export interface City {
  /** The building that the link leads to. */
  self: string;
  others: Place[];
}

export const EMOTES = ['wave', 'cheer', 'clap', 'laugh', 'dance', 'shake'] as const;
export type Emote = (typeof EMOTES)[number];

export interface Act {
  name: Emote;
  /** Another number for every new one, also when it is the same again. */
  turn: number;
  /** Shaking hands needs two. */
  to: string | null;
}

export interface Stance {
  /** The closest building. Everybody has their own on the first lot, so places are told from it. */
  near: string;
  x: number;
  y: number;
  z: number;
  facing: number;
  /** In metres per second. */
  speed: number;
  act: Act | null;
}

export interface Person extends Stance {
  id: string;
  name: string | null;
}

const isId = (value: unknown): value is string =>
  typeof value === 'string' && /^[\w-]{1,43}$/.test(value);
const within = (value: unknown, most: number): number | null =>
  typeof value === 'number' && Math.abs(value) <= most ? Math.round(value * 100) / 100 : null;

function toAct(value: unknown): Act | null {
  const { name, turn, to } = (value ?? {}) as Partial<Act>;
  const known = EMOTES.find((one) => one === name);
  if (!known || !Number.isSafeInteger(turn)) return null;
  return { name: known, turn: turn!, to: isId(to) ? to : null };
}

/** Takes nothing for granted that comes from a page. */
export function toStance(value: unknown): Stance | null {
  const given = (value ?? {}) as Partial<Record<keyof Stance, unknown>>;
  const [x, y, z] = [within(given.x, 200), within(given.y, 60), within(given.z, 200)];
  const [facing, speed] = [within(given.facing, 100), within(given.speed, 12)];
  if (!isId(given.near) || x === null || y === null || z === null) return null;
  if (facing === null || speed === null) return null;
  return { near: given.near, x, y, z, facing, speed, act: toAct(given.act) };
}

export interface Said {
  /** Who said it. The name is the one of their building. */
  id: string;
  name: string | null;
  text: string;
  at: number;
}

export const LONGEST = 200;

/** One line of plain text, without signs that turn the words of others around. */
export function toWords(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 4 * LONGEST) return null;
  const text = value
    .replace(/[\p{Cc}\p{Cs}\p{Co}\u202a-\u202e\u2066-\u2069]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text ? text.slice(0, LONGEST) : null;
}
