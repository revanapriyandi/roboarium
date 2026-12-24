// What a computer and those who watch it from elsewhere say to each other.
// The key in the link opens the envelope. What is inside needs a key of its own, which only
// devices get that the owner let in. So a link that got into the wrong hands shows nothing.
import type { AgentDetail, Room } from './types.ts';

export interface Envelope {
  /** The public key of the computer, new with every start. */
  desk: string;
  /** For every device that may come in, by its id: the key to what is inside. */
  grants: Record<string, string>;
  /** `Shown`, sealed. Empty while nobody may come in. */
  inside: string;
}

export interface Shown {
  /** Grows with every message, so that nobody can play an old one again. */
  seq: number;
  room: Room;
  /** Of the agents that somebody looks at closely. */
  details: AgentDetail[];
}

export interface Grant {
  key: string;
}

export interface Device {
  /** Its public key. The private one never leaves the browser. */
  key: string;
  /** Such as "Android". Whoever knocks chooses it, so it proves nothing. */
  name: string;
}

export interface FromPage {
  /** Asks the owner to be let in. */
  knock?: Device;
  /** `Ask`, sealed with the key from inside: only for those who are in. */
  ask?: string;
}

export interface Ask {
  /** The id of an agent. There is nothing else to ask for: who watches cannot steer. */
  detail: string;
}
