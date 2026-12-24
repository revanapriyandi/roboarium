// What the visitor can do where they stand, with one key or one click.
import type { Ray } from 'three';

import type { Building } from './building.ts';
import type { createNeighbours } from './neighbours.ts';
import type { Offer } from './options.ts';
import type { createPeople } from './people.ts';
import { stationHit } from './stations.ts';
import type { createWalk } from './walk.ts';

interface Around {
  building: Building;
  neighbours: ReturnType<typeof createNeighbours>;
  people: ReturnType<typeof createPeople>;
}

export function createOffers(
  { building, neighbours, people }: Around,
  walk: ReturnType<typeof createWalk>,
  onOffer: (offer: Offer) => void,
) {
  let offer: Offer = null;
  const now = (): Offer => {
    if (!walk.isOn()) return null;
    if (building.guard.asks() || neighbours.isAsking()) return 'card';
    if (people.near()) return 'greet';
    if (walk.isAtMeeting()) return 'meeting';
    if (building.isAtDesk()) return 'desk';
    if (walk.isAtLift()) return 'lift';
    if (walk.near() !== null || walk.isSitting()) return null;
    return walk.station() ?? (walk.seat() ? 'sit' : null);
  };
  return {
    offer: (): Offer => offer,
    tick: (): void => {
      const next = now();
      if (next !== offer) onOffer((offer = next));
    },
    /** What is clicked, when the visitor stands before it. */
    hit: (ray: Ray): Exclude<Offer, null> | null => {
      if (!offer) return null;
      const station = walk.station();
      const hit = station && stationHit(ray, building.originOf(walk.level()));
      return station ? (hit === station ? station : null) : offer;
    },
    /** The lift and the desk ask something first, which the page does. */
    act: (): void => {
      if (offer === 'card' && !building.guard.present()) neighbours.present();
      if (offer === 'greet') people.shake();
      const seat = offer === 'sit' ? walk.seat() : null;
      if (seat) walk.sitOn(seat);
    },
  };
}
