// The weather of the real Jakarta for the city, from the open data of BMKG, the weather service of
// Indonesia. Everybody gets the same city, so everybody has the same sky. The request says nothing
// about you or your agents, and `ROBOARIUM_WEATHER=off` leaves it out.
import type { Forecast, Hour } from '../../shared/types.ts';

/** Gambir, in the middle of Jakarta. */
const PLACE = 'https://www.bmkg.go.id/publik/cuaca/31.71.01.1001';
const HOUR = 3_600_000;
/** BMKG has news twice a day. After a failure the next try is sooner. */
const FRESH = { good: HOUR, bad: 5 * 60_000 };
const KEPT = 9; // points of three hours

/** From their code to how hard it rains, from 0 to 1. Everything from 60 on is wet. */
const RAIN: Record<number, number> = { 60: 0.35, 61: 0.4, 63: 0.7, 65: 1, 80: 0.5, 95: 1, 97: 1 };
const rainOf = (code: number): number => RAIN[code] ?? (code >= 60 ? 0.5 : 0);

/** Takes nothing for granted that comes from elsewhere. */
export function toForecast(body: unknown): Forecast | null {
  const days = (body as any)?.data?.[0]?.cuaca;
  if (!Array.isArray(days)) return null;
  const hours = days.flat().flatMap((one: any): Hour[] => {
    const [at, clouds, degrees] = [Date.parse(one?.datetime), one?.tcc, one?.t];
    const isUsable = [at, clouds, degrees, one?.weather].every(Number.isFinite);
    if (!isUsable) return [];
    const rain = rainOf(one.weather);
    return [{ at, clouds: Math.min(Math.max(clouds / 100, 0), 1), rain, degrees }];
  });
  hours.sort((a, b) => a.at - b.at);
  return hours.length > 1 ? { source: 'BMKG', place: 'Jakarta', hours } : null;
}

/** Asks now and then in the background, and answers at once with what is known. */
export function createForecast(ask = fetch): (now: number) => Forecast | undefined {
  let known: Forecast | null = null;
  let next = 0;
  const look = async (): Promise<void> => {
    try {
      const response = await ask(PLACE, { signal: AbortSignal.timeout(20_000) });
      const forecast = response.ok ? toForecast(await response.json()) : null;
      if (forecast) known = forecast;
      else next = Date.now() + FRESH.bad;
    } catch {
      // Without a network the page makes its own weather.
      next = Date.now() + FRESH.bad;
    }
  };
  return (now) => {
    if (process.env.ROBOARIUM_WEATHER === 'off') return undefined;
    if (now > next) {
      next = now + FRESH.good;
      void look();
    }
    if (!known) return undefined;
    // From the last point that has passed on, so that the page always has one on both sides.
    const from = Math.max(
      known.hours.findLastIndex(({ at }) => at <= now),
      0,
    );
    const hours = known.hours.slice(from, from + KEPT);
    return hours.length > 1 ? { ...known, hours } : undefined;
  };
}
