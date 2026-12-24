// What time it is in the world: that of the visitor, unless they chose day or night.
const SUNRISE = 6;
const SUNSET = 18;
const TWILIGHT = 1.6; // hours

export const hourOf = (date: Date): number => date.getHours() + date.getMinutes() / 60;

export const isNight = (hour: number): boolean => hour < SUNRISE || hour >= SUNSET;

/** Somebody who wants light at midnight gets a friendly morning. */
export function hourFor(isDark: boolean, now: Date): number {
  const hour = hourOf(now);
  if (isNight(hour) === isDark) return hour;
  return isDark ? 0 : 10;
}

export interface Light {
  /** 1 at sunrise and sunset, and 0 long before and after. */
  glow: number;
  /** From where the sun or the moon shines: right in the morning, left in the evening. */
  from: [x: number, y: number, z: number];
}

export function lightAt(hour: number): Light {
  const since = isNight(hour) ? (hour - SUNSET + 24) % 24 : hour - SUNRISE;
  const angle = (since / 12) * Math.PI;
  const toTwilight = Math.min(since, 12 - since);
  return {
    glow: Math.max(1 - toTwilight / TWILIGHT, 0),
    // Never quite at the horizon, because shadows would become endless.
    from: [Math.cos(angle) * 34, Math.max(Math.sin(angle) * 40, 15), 24],
  };
}
