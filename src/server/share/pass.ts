// The access card of this computer: the number of its building, and which devices may come in.
import { createHash } from 'node:crypto';

import type { Room } from '../../shared/types.ts';
import { roomOf } from '../relay/rooms.ts';
import { knownIdentity, readIdentity, writeIdentity } from './identity.ts';

export type Pass = Pick<Room, 'building' | 'guests' | 'neighbours'>;

/** From the address at the relay, which leads nowhere back. A new link makes a new number. */
export function buildingOf(owner: string): string {
  const hash = createHash('sha256')
    .update(`building/${roomOf(owner)}`)
    .digest('hex');
  return `RB-${hash.slice(0, 4)}-${hash.slice(4, 8)}`.toUpperCase();
}

export function createPass(): () => Pass {
  let last = readIdentity();
  return () => {
    last = knownIdentity() ?? last;
    return { building: buildingOf(last.owner), guests: last.guests };
  };
}

/** `roboarium connect` notices it, and changes the lock. False when the device is unknown. */
export function removeGuest(key: string): boolean {
  const identity = knownIdentity();
  const guests = identity?.guests.filter((guest) => guest.key !== key);
  if (!identity || !guests || guests.length === identity.guests.length) return false;
  writeIdentity({ ...identity, guests });
  return true;
}
