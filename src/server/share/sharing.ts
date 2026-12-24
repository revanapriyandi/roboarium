// Shows the agents of this computer to those who have the link. It only reads from the local
// server, and has no way to steer anything.
import type { AgentDetail, Room } from '../../shared/types.ts';
import { importKey, seal, toBytes, toText, unseal } from '../../shared/seal.ts';
import type { Ask, Device, Envelope, FromPage, Shown } from '../../shared/watch.ts';
import { roomOf } from '../relay/rooms.ts';
import { createDoor, type DoorOptions } from './door.ts';
import { eventsOf } from './events.ts';
import type { Identity } from './identity.ts';
import { shareableDetail, shareableRoom } from './shareable.ts';

const EVERY = 1000;
/** Also when nothing changed, so that those who watch can tell quiet from lost. */
const STILL_THERE = 20_000;
/** How long somebody is taken to look at an agent after asking for it. */
const LOOKING = 60_000;
const MOST_DETAILS = 6;
const RETRY = { first: 1000, longest: 30_000 };

export interface Local {
  port: number;
  key: string;
}

export interface ShareOptions {
  local: Local;
  relay: string;
  identity: Identity;
  onKnock: DoorOptions['onKnock'];
  onGuests: (guests: Device[]) => void;
  allowed: DoorOptions['allowed'];
  /** `unknown`: the relay only takes computers whose owner signed in there. */
  onChange: (state: 'here' | 'lost' | 'replaced' | 'unknown', watching: number) => void;
}

const pause = (time: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const timer = setTimeout(resolve, time);
    signal.addEventListener('abort', () => (clearTimeout(timer), resolve()), { once: true });
  });

export async function share(options: ShareOptions, signal: AbortSignal): Promise<void> {
  const { local, relay, identity, onChange, ...answers } = options;
  const id = roomOf(identity.owner);
  const key = await importKey(identity.key);
  const door = await createDoor({ room: id, guests: identity.guests, ...answers });
  let insideKey = await importKey(door.key());
  const toLocal = { authorization: `Bearer ${local.key}` };
  const toRelay = { authorization: `Bearer ${identity.owner}` };
  const here = `http://localhost:${local.port}`;

  let room: Room | null = null;
  let watching = 0;
  let isDue = false;
  let seq = 0;
  let reading: AbortController | null = null;
  const lookedAt = new Map<string, number>();

  /** The local server looks more often while somebody listens, so only when it is of use. */
  const read = async (stop: AbortSignal): Promise<void> => {
    while (!stop.aborted) {
      try {
        const stream = await fetch(`${here}/api/stream`, { headers: toLocal, signal: stop });
        for await (const { data } of eventsOf(stream)) {
          room = JSON.parse(data) as Room;
          isDue = true;
        }
      } catch {
        // It was closed, or starts again. Below is the next try.
      }
      await pause(RETRY.first, stop);
    }
  };

  const watch = (count: number): void => {
    if (count > watching) isDue = true;
    watching = count;
    if (count && !reading) {
      reading = new AbortController();
      void read(reading.signal);
    } else if (!count) {
      reading?.abort();
      [reading, room] = [null, null];
    }
    onChange('here', count);
  };

  const hear = async (data: string): Promise<void> => {
    try {
      const { knock, ask } = await unseal<FromPage>(key, id, 'page', toBytes(data));
      if (knock && (await door.knock(knock))) isDue = true;
      if (!ask) return;
      const { detail } = await unseal<Ask>(insideKey, id, 'page', toBytes(ask));
      if (typeof detail !== 'string' || detail.length > 300) return;
      lookedAt.delete(detail);
      lookedAt.set(detail, Date.now());
      // The oldest one goes.
      if (lookedAt.size > MOST_DETAILS) lookedAt.delete(lookedAt.keys().next().value!);
      isDue = true;
    } catch {
      // Not from somebody with the link, or not from somebody who is in.
    }
  };

  const detailsOf = async (now: number): Promise<AgentDetail[]> => {
    for (const [agent, at] of lookedAt) if (now - at > LOOKING) lookedAt.delete(agent);
    const all = await Promise.all(
      [...lookedAt.keys()].map(async (agent) => {
        const path = `${here}/api/agents/${encodeURIComponent(agent)}`;
        const answer = await fetch(path, { headers: toLocal, signal });
        return answer.ok ? [shareableDetail((await answer.json()) as AgentDetail)] : [];
      }),
    );
    return all.flat();
  };

  const send = async (stop: AbortSignal): Promise<void> => {
    let sentAt = 0;
    while (!stop.aborted) {
      await pause(EVERY, stop);
      const now = Date.now();
      if (await door.refresh()) {
        insideKey = await importKey(door.key());
        isDue = true;
      }
      if (stop.aborted || !watching || !room || (!isDue && now - sentAt < STILL_THERE)) continue;
      isDue = false;
      try {
        seq = Math.max(seq + 1, now);
        let inside = '';
        if (door.hasGuests()) {
          const shown: Shown = { seq, room: shareableRoom(room), details: await detailsOf(now) };
          inside = toText(await seal(insideKey, id, 'desk', shown));
        }
        const envelope: Envelope = { desk: door.desk, grants: door.grants(), inside };
        const body = await seal(key, id, 'desk', envelope);
        const answer = await fetch(`${relay}/desk`, {
          method: 'POST',
          headers: toRelay,
          body,
          signal: stop,
        });
        if (answer.ok) sentAt = now;
        else isDue = true;
      } catch {
        isDue = true;
      }
    }
  };

  let wait = RETRY.first;
  while (!signal.aborted) {
    const line = new AbortController();
    const stop = AbortSignal.any([signal, line.signal]);
    let isReplaced = false;
    try {
      const stream = await fetch(`${relay}/desk`, { headers: toRelay, signal: stop });
      if (stream.status === 403) return onChange('unknown', 0);
      if (!stream.ok) throw new Error(`HTTP ${stream.status}`);
      wait = RETRY.first;
      void send(stop);
      for await (const { name, data } of eventsOf(stream)) {
        if (name === 'watching') watch(Number(data) || 0);
        // Not awaited: the owner may take a while to answer the door.
        if (name === 'ask') void hear(data);
        // Not left from here: closing the line can fail, and that would begin it all again.
        isReplaced ||= name === 'replaced';
      }
    } catch {
      // The relay is away. Below is the next try.
    }
    line.abort();
    watch(0);
    if (isReplaced) return onChange('replaced', 0);
    if (signal.aborted) return;
    onChange('lost', 0);
    await pause(wait * (0.7 + Math.random() * 0.6), signal);
    wait = Math.min(wait * 2, RETRY.longest);
  }
}
