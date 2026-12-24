// The weather over the whole city, the same for everybody at the same time. It is that of a real
// place. Without a network it comes from the clock alone, which is the same one in every country.
import type { Forecast, SkyKind } from '../../../shared/types.ts';

/** Everything from 0 to 1. The rest are the kinds of clouds, and `veil.ts` and `heaps.ts` draw them. */
export interface Weather {
  /** How much of the light they take. */
  clouds: number;
  /** To 1 for a downpour. */
  rain: number;
  /** How much the air hides what is far away. */
  haze: number;
  cirrus: number;
  flakes: number;
  sheet: number;
  cumulus: number;
  rolls: number;
  towers: number;
  storm: number;
}

type Clouds = Omit<Weather, 'clouds' | 'rain'>;
const NONE: Clouds = {
  haze: 0,
  cirrus: 0,
  flakes: 0,
  sheet: 0,
  cumulus: 0,
  rolls: 0,
  towers: 0,
  storm: 0,
};

/**
 * Which clouds usually belong to what a weather service says. It measures how much of the sky they
 * cover, and does not name them. `cover` is how much that can be, because the word counts more.
 */
const SKIES: Record<SkyKind, Partial<Clouds> & { cover: [least: number, most: number] }> = {
  clear: { cover: [0, 0.15], cirrus: 0.5, cumulus: 0.14 },
  partly: { cover: [0.2, 0.45], cirrus: 0.5, flakes: 0.45, cumulus: 1 },
  cloudy: { cover: [0.6, 0.9], flakes: 0.5, sheet: 0.52, cumulus: 0.3, rolls: 1 },
  haze: { cover: [0.3, 0.6], haze: 0.7, cirrus: 0.3, sheet: 0.3, cumulus: 0.14 },
  fog: { cover: [0.7, 1], haze: 1, sheet: 0.8, rolls: 0.4 },
  drizzle: { cover: [0.8, 1], haze: 0.2, sheet: 0.82, rolls: 0.9 },
  rain: { cover: [0.9, 1], haze: 0.35, sheet: 0.95, rolls: 0.8 },
  downpour: { cover: [0.95, 1], haze: 0.55, sheet: 1, rolls: 0.6 },
  shower: { cover: [0.5, 0.8], haze: 0.1, flakes: 0.3, sheet: 0.2, cumulus: 0.6, towers: 1 },
  storm: { cover: [0.9, 1], haze: 0.35, sheet: 0.62, rolls: 0.5, towers: 0.45, storm: 1 },
};

const cloudsOf = (kind: SkyKind): Clouds => {
  const { cover: _, ...clouds } = SKIES[kind];
  return { ...NONE, ...clouds };
};

/** Something between two of them. */
export function blend<T extends object>(from: T, to: T, share: number): T {
  const mixed = Object.entries(from).map(([name, value]) => [
    name,
    value + (to[name as keyof T] as number) * share - value * share,
  ]);
  return Object.fromEntries(mixed) as T;
}

const TURN = 25 * 60_000; // milliseconds from one kind of weather to the next

const soft = (share: number): number => share * share * (3 - 2 * share);
const between = (value: number, from: number, to: number): number =>
  soft(Math.min(Math.max((value - from) / (to - from), 0), 1));

/** Always the same number from 0 to 1 for the same turn. */
function chance(turn: number): number {
  let mix = Math.imul(turn ^ (turn >>> 15), 0x2c1b3c6d);
  mix = Math.imul(mix ^ (mix >>> 12), 0x297a2d39);
  return ((mix ^ (mix >>> 15)) >>> 0) / 2 ** 32;
}

/** Between the hours of the forecast one kind of weather slowly turns into the next. */
function forecastAt({ hours }: Forecast, now: number): Weather | null {
  const next = hours.findIndex(({ at }) => at > now);
  const to = hours[next];
  if (!to) return null;
  // It often starts with the hour that comes next.
  const from = hours[next - 1] ?? { ...to, at: now };
  const [before, after] = [from, to].map(({ kind, clouds, rain }): Weather => {
    const [least, most] = SKIES[kind].cover;
    return { clouds: Math.min(Math.max(clouds, least), most), rain, ...cloudsOf(kind) };
  }) as [Weather, Weather];
  return blend(before, after, soft((now - from.at) / (to.at - from.at)));
}

export function weatherAt(now: number, forecast?: Forecast): Weather {
  const real = forecast && forecastAt(forecast, now);
  if (real) return real;
  const turn = Math.floor(now / TURN);
  const [from, to] = [chance(turn), chance(turn + 1)];
  const value = from + (to - from) * soft(now / TURN - turn);
  const [clouds, rain] = [between(value, 0.35, 0.8), between(value, 0.72, 0.92)];
  const fair = blend(cloudsOf('clear'), cloudsOf('partly'), Math.min(clouds / 0.4, 1));
  const covered = blend(fair, cloudsOf('cloudy'), Math.max(clouds - 0.4, 0) / 0.6);
  return { clouds, rain, ...blend(covered, cloudsOf('rain'), rain) };
}
