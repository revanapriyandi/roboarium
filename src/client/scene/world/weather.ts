// The weather over the whole city, the same for everybody at the same time. It is that of a real
// place. Without a network it comes from the clock alone, which is the same one in every country.
import type { Forecast } from '../../../shared/types.ts';

export interface Weather {
  /** How much of the sky is covered, from 0 to 1. */
  clouds: number;
  /** From 0 for none to 1 for a downpour. */
  rain: number;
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
  const share = soft((now - from.at) / (to.at - from.at));
  const mix = (a: number, b: number): number => a + (b - a) * share;
  return { clouds: mix(from.clouds, to.clouds), rain: mix(from.rain, to.rain) };
}

export function weatherAt(now: number, forecast?: Forecast): Weather {
  const real = forecast && forecastAt(forecast, now);
  if (real) return real;
  const turn = Math.floor(now / TURN);
  const [from, to] = [chance(turn), chance(turn + 1)];
  const value = from + (to - from) * soft(now / TURN - turn);
  return { clouds: between(value, 0.35, 0.8), rain: between(value, 0.72, 0.92) };
}
