// How the camera in the air gets to another place, and closer to it or further away. Everything
// starts softly, and what is changed on the way goes on from where it is.
import { Spherical, Vector3 } from 'three';

import { nearest } from './places.ts';
import { pull, type Spring, springAt } from './spring.ts';

export interface Flight {
  to: Vector3;
  offset: Vector3;
  /** Faster above 1, and how far it goes around on the way, in radians. */
  pace?: number;
  spin?: number;
}

const PACE = { flight: 4.2, wheel: 9, turn: 9 };
/** For visitors who want less motion everything is there at once. */
const AT_ONCE = 1e3;
const UP = new Vector3(0, 1, 0);

/** Moves `target`, and `offset` from it to the camera. Both belong to the view. */
export function createFlight(target: Vector3, offset: Vector3, isCalm: boolean) {
  let flight: Flight | null = null;
  let from: (Flight & { done: Spring }) | null = null;
  let zoom: { now: Spring; to: number; anchor: Vector3 | null } | null = null;
  let turn: { theta: Spring; phi: Spring; to: { theta: number; phi: number } } | null = null;
  const ball = new Spherical();
  return {
    /** Where it goes, which can still be moved. Null when it has arrived. */
    now: (): Flight | null => flight,
    begin: (to: Vector3, way: Vector3, about: Pick<Flight, 'pace' | 'spin'> = {}): void => {
      [flight, from, zoom, turn] = [{ to, offset: way, ...about }, null, null, null];
    },
    /** Somebody does not want to wait for the end of a long one. */
    hurry: (): void => {
      if (flight) flight.pace = 1;
    },
    stop: (): void => {
      [flight, turn] = [null, null];
    },
    /** The distance from the target, from `now` to `to`. `anchor` stays where it is on the page. */
    zoom: (now: number, to: (wish: number) => number, anchor: Vector3 | null = null): void => {
      flight = null;
      zoom = { now: zoom?.now ?? springAt(now), to: to(zoom?.to ?? now), anchor };
    },
    /** Goes around the target, by the shorter way. */
    turn: (theta: number, phi: number): void => {
      flight = null;
      ball.setFromVector3(offset);
      turn ??= { theta: springAt(ball.theta), phi: springAt(ball.phi), to: { theta: 0, phi: 0 } };
      turn.to = { theta: turn.theta.at + nearest(theta - turn.theta.at), phi };
    },
    /** Where it turns to, or is. */
    facing: (): { theta: number; phi: number } => {
      if (turn) return turn.to;
      const { theta, phi } = ball.setFromVector3(offset);
      return { theta, phi };
    },
    holdZoom: (): void => {
      [zoom, turn] = [null, null];
    },
    tick: (passed: number): void => {
      if (flight) {
        from ??= { to: target.clone(), offset: offset.clone(), done: springAt(0) };
        const share = isCalm ? 1 : pull(from.done, 1, PACE.flight * (flight.pace ?? 1), passed);
        target.lerpVectors(from.to, flight.to, share);
        offset.lerpVectors(from.offset, flight.offset, share);
        if (flight.spin) offset.applyAxisAngle(UP, flight.spin * (1 - share));
        const left = offset.distanceTo(flight.offset) + target.distanceTo(flight.to);
        if (left < 0.02) flight = null;
      } else if (zoom) {
        const was = offset.length();
        offset.setLength(pull(zoom.now, zoom.to, isCalm ? AT_ONCE : PACE.wheel, passed));
        if (zoom.anchor) {
          target
            .sub(zoom.anchor)
            .multiplyScalar(offset.length() / was)
            .add(zoom.anchor);
        }
        if (Math.abs(zoom.now.at - zoom.to) < 0.01) zoom = null;
      }
      if (!turn) return;
      const pace = isCalm ? AT_ONCE : PACE.turn;
      const theta = pull(turn.theta, turn.to.theta, pace, passed);
      const phi = pull(turn.phi, turn.to.phi, pace, passed);
      offset.setFromSphericalCoords(offset.length(), phi, theta);
      if (Math.abs(theta - turn.to.theta) + Math.abs(phi - turn.to.phi) < 0.0005) turn = null;
    },
  };
}
