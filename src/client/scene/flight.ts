// How the camera in the air gets to another place, and closer to it or further away. Everything
// starts softly, and what is changed on the way goes on from where it is.
import type { Vector3 } from 'three';

import { pull, type Spring, springAt } from './spring.ts';

export interface Flight {
  to: Vector3;
  offset: Vector3;
}

const PACE = { flight: 4.2, wheel: 9 };
/** For visitors who want less motion everything is there at once. */
const AT_ONCE = 1e3;

/** Moves `target`, and `offset` from it to the camera. Both belong to the view. */
export function createFlight(target: Vector3, offset: Vector3, isCalm: boolean) {
  let flight: Flight | null = null;
  let from: (Flight & { done: Spring }) | null = null;
  let zoom: { now: Spring; to: number } | null = null;
  return {
    /** Where it goes, which can still be moved. Null when it has arrived. */
    now: (): Flight | null => flight,
    begin: (to: Vector3, way: Vector3): void => {
      [flight, from, zoom] = [{ to, offset: way }, null, null];
    },
    stop: (): void => {
      flight = null;
    },
    /** The distance from the target, from `now` to `to`. */
    zoom: (now: number, to: (wish: number) => number): void => {
      flight = null;
      zoom = { now: zoom?.now ?? springAt(now), to: to(zoom?.to ?? now) };
    },
    holdZoom: (): void => {
      zoom = null;
    },
    tick: (passed: number): void => {
      if (flight) {
        from ??= { to: target.clone(), offset: offset.clone(), done: springAt(0) };
        const share = isCalm ? 1 : pull(from.done, 1, PACE.flight, passed);
        target.lerpVectors(from.to, flight.to, share);
        offset.lerpVectors(from.offset, flight.offset, share);
        const left = offset.distanceTo(flight.offset) + target.distanceTo(flight.to);
        if (left < 0.02) flight = null;
      } else if (zoom) {
        offset.setLength(pull(zoom.now, zoom.to, isCalm ? AT_ONCE : PACE.wheel, passed));
        if (Math.abs(zoom.now.at - zoom.to) < 0.01) zoom = null;
      }
    },
  };
}
