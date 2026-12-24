// Who may come in. The owner is asked once for every device.
import { randomBytes } from 'node:crypto';

import { codeOf, deviceId, grant, makePair, publicOf } from '../../shared/door.ts';
import type { Device } from '../../shared/watch.ts';

const MOST_GUESTS = 20;
const MOST_WAITING = 3;

export interface DoorOptions {
  room: string;
  /** Those who were let in before. */
  guests: Device[];
  /** Asks the owner. `code` stands on the screen of the device as well. */
  onKnock: (name: string, code: string) => Promise<boolean>;
  onGuests: (guests: Device[]) => void;
}

/** The name comes from outside and is printed in a terminal: letters and digits only. */
export const plainName = (name: unknown): string =>
  (typeof name === 'string' ? name : '').replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(0, 40) || '?';

export async function createDoor({ room, guests, onKnock, onGuests }: DoorOptions) {
  const pair = await makePair();
  const key = randomBytes(32).toString('base64url');
  const grants = new Map<string, string>();
  /** Also those who were refused: they are not asked about again until the next start. */
  const asked = new Set<string>();
  let waiting = 0;

  const letIn = async (guest: Device): Promise<void> => {
    grants.set(await deviceId(guest.key), await grant(pair, guest.key, room, key));
  };
  const known = [...guests];
  for (const guest of known) await letIn(guest);

  return {
    /** Opens what is inside. New with every start, so who was removed stays out. */
    key,
    desk: await publicOf(pair),
    grants: (): Record<string, string> => Object.fromEntries(grants),
    hasGuests: (): boolean => grants.size > 0,
    /** True when somebody new may come in now. */
    knock: async (from: Device): Promise<boolean> => {
      if (typeof from?.key !== 'string' || from.key.length > 100) return false;
      const id = await deviceId(from.key);
      if (grants.has(id) || asked.has(id)) return false;
      if (waiting >= MOST_WAITING || known.length >= MOST_GUESTS) return false;
      // Throws for anything that is not a key, before the owner is bothered.
      await grant(pair, from.key, room, key);
      asked.add(id);
      waiting += 1;
      const guest = { key: from.key, name: plainName(from.name) };
      const isWelcome = await onKnock(guest.name, await codeOf(guest.key, room)).finally(() => {
        waiting -= 1;
      });
      if (!isWelcome) return false;
      known.push(guest);
      await letIn(guest);
      onGuests(known);
      return true;
    },
  };
}
