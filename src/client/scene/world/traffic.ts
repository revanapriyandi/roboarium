// Where every car is. No drawing here, so that the rules of the road can be tested.
import { STREETS } from './lots.ts';

export interface Car {
  isVan: boolean;
  /** Metres from the start of its lane. */
  at: number;
  speed: number;
  pace: number;
  lane: Lane;
}

interface Lane {
  isAcross: boolean;
  /** Which way it goes, and where it lies. */
  way: 1 | -1;
  side: number;
  /** Where other streets cross it, from its start on. */
  crossings: { at: number; name: string }[];
}

export interface Place {
  x: number;
  z: number;
}

export const ROAD = 340; // metres from one end to the other
export const LONG = { car: 3.8, van: 4.8 };
const LANE = 1.25; // from the middle of the street
const GAP = 2.2; // between two cars that wait
const WAIT = 4.5; // from the middle of a crossing to the line where cars wait
const BRAKE = 7;
const START = 2.6;

function laneOf(isAcross: boolean, way: 1 | -1, i: number): Lane {
  const street = (isAcross ? STREETS.across : STREETS.along)[i]!;
  // Everybody drives on the right.
  const side = street + LANE * way * (isAcross ? 1 : -1);
  const others = isAcross ? STREETS.along : STREETS.across;
  const crossings = others
    .map((other, k) => ({
      at: ROAD / 2 + other * way,
      name: isAcross ? `${k}/${i}` : `${i}/${k}`,
    }))
    .sort((a, b) => a.at - b.at);
  return { isAcross, way, side, crossings };
}

export function placeOf({ lane, at }: Car): Place {
  const along = (at - ROAD / 2) * lane.way;
  return lane.isAcross ? { x: along, z: lane.side } : { x: lane.side, z: along };
}

const longOf = ({ isVan }: Car): number => (isVan ? LONG.van : LONG.car);

/** From this car to the back of the next one in its lane. */
function roomAhead(car: Car, cars: Car[]): number {
  let room = Infinity;
  for (const other of cars) {
    if (other === car || other.lane !== car.lane) continue;
    const away = (other.at - car.at + ROAD) % ROAD;
    room = Math.min(room, away - (longOf(car) + longOf(other)) / 2);
  }
  return room;
}

/** From the front of this car to somebody who stands in its lane. */
function roomToWalker(car: Car, walker: Place | null): number {
  if (!walker) return Infinity;
  const { x, z } = placeOf(car);
  const { isAcross, way } = car.lane;
  const [ahead, aside] = isAcross
    ? [(walker.x - x) * way, walker.z - z]
    : [(walker.z - z) * way, walker.x - x];
  const front = longOf(car) / 2;
  return Math.abs(aside) < 1.7 && ahead > front - 0.5 ? ahead - front : Infinity;
}

export function createTraffic() {
  const cars: Car[] = [];
  for (const [isAcross, streets] of [
    [true, STREETS.across],
    [false, STREETS.along],
  ] as const) {
    streets.forEach((_, i) => {
      for (const way of [1, -1] as const) {
        const lane = laneOf(isAcross, way, i);
        const { crossings } = lane;
        for (const ahead of [0, 2]) {
          const number = cars.length;
          cars.push({
            isVan: number % 4 === 1,
            // Halfway between two crossings, so that nobody starts on one.
            at: crossings[(i + ahead) % crossings.length]!.at - 18,
            speed: 0,
            pace: 7 + (number % 3) * 1.3,
            lane,
          });
        }
      }
    });
  }
  /** Who may drive over a crossing right now. */
  const owners = new Map<string, Car>();

  const roomToCrossing = (car: Car, room: number): number => {
    const front = car.at + longOf(car) / 2;
    const next = car.lane.crossings.find(({ at }) => car.at - longOf(car) / 2 < at + WAIT);
    if (!next) return Infinity;
    if (owners.get(next.name) === car) return Infinity;
    const left = next.at - WAIT - front;
    // Whoever would have to stop on the crossing waits in front of it.
    const canPass = room > left + 2 * WAIT + longOf(car) + GAP;
    if (left < BRAKE && canPass && !owners.has(next.name)) {
      owners.set(next.name, car);
      return Infinity;
    }
    return left;
  };

  const release = (): void => {
    for (const [name, car] of owners) {
      const crossing = car.lane.crossings.find((one) => one.name === name)!;
      const back = car.at - longOf(car) / 2;
      if (back > crossing.at + WAIT || car.at < crossing.at - 20) owners.delete(name);
    }
  };

  return {
    cars,
    tick: (passed: number, walker: Place | null): void => {
      release();
      for (const car of cars) {
        const room = roomAhead(car, cars);
        const free = Math.min(
          room - GAP,
          roomToWalker(car, walker) - GAP,
          roomToCrossing(car, room),
        );
        // As fast as it can still stop in time.
        const safe = Math.sqrt(Math.max(free - 0.1, 0) * BRAKE);
        car.speed = Math.min(car.speed + START * passed, car.pace, safe);
        car.at = (car.at + car.speed * passed) % ROAD;
      }
    },
  };
}
