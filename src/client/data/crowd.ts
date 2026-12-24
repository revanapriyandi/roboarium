// The other people on the streets. The scene asks in every picture, so this goes past React.
import type { Person, Said, Stance } from '../../shared/city.ts';
import { hasLink, isRelay } from './watch.ts';

const EVERY = 200; // milliseconds

export interface Crowd {
  people: () => Person[];
  /** The id under which others see this visitor. */
  me: () => string;
  /** Where the visitor is now, or null inside of a building. Can be called in every picture. */
  tell: (stance: Stance | null) => void;
  /** Gives the status: 204 when it was heard, 409 from inside a building, 429 for too much. */
  say: (text: string) => Promise<number>;
  /** Gives the way to stop listening. */
  onSaid: (hear: (said: Said) => void) => () => void;
  /** Nothing more from this person, until the page starts again. */
  mute: (id: string) => void;
}

const send = (path: string, body: string): Promise<Response> =>
  fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body });

function joinCrowd(): Crowd {
  let [people, me, secret]: [Person[], string, string] = [[], '', ''];
  let [last, at, isBusy] = ['', 0, false];
  const [ears, muted] = [new Set<(said: Said) => void>(), new Set<string>()];
  const stream = new EventSource('/city');
  stream.addEventListener('you', ({ data }) => {
    ({ id: me, secret } = JSON.parse(data as string) as { id: string; secret: string });
    last = '';
  });
  stream.addEventListener('people', ({ data }) => {
    people = JSON.parse(data as string) as Person[];
  });
  stream.addEventListener('said', ({ data }) => {
    const said = JSON.parse(data as string) as Said;
    if (!muted.has(said.id)) for (const hear of ears) hear(said);
  });
  stream.onerror = () => {
    people = [];
  };
  return {
    people: () => people,
    me: () => me,
    tell: (stance) => {
      const now = performance.now();
      if (!secret || isBusy || now - at < EVERY) return;
      const body = JSON.stringify({ secret, stance });
      if (body === last) return;
      [last, at, isBusy] = [body, now, true];
      send('/city', body)
        // It is told again when the server did not take it.
        .then(({ ok }) => ok || (last = ''))
        .catch(() => (last = ''))
        .finally(() => (isBusy = false));
    },
    say: async (text) => (await send('/city/say', JSON.stringify({ secret, text }))).status,
    onSaid: (hear) => {
      ears.add(hear);
      return () => ears.delete(hear);
    },
    mute: (id) => void muted.add(id),
  };
}

/** One for the whole page, also when the scene is made anew. Null where there is no city. */
export const crowd = isRelay && hasLink ? joinCrowd() : null;
