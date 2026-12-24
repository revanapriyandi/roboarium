// Passes sealed messages on, and keeps only the last one of every computer, in memory.
import { createHash } from 'node:crypto';
import type { ServerResponse } from 'node:http';

import type { City } from '../../shared/city.ts';

export const LIMITS = {
  rooms: 5000,
  watchers: 20,
  /** As many as the map of the page has room for. */
  neighbours: 8,
  /** Bytes of all last messages together. */
  memory: 256 * 1024 * 1024,
  /** Of a page that reads too slowly. */
  behind: 4 * 1024 * 1024,
};

interface Room {
  desk: ServerResponse | null;
  watchers: Set<ServerResponse>;
  last: string;
}

/** The address of a room follows from the token of its owner, so nobody else can speak in it. */
export const roomOf = (token: string): string =>
  createHash('sha256').update(token).digest('base64url');

/** For everybody to see. Unlike the address of the room it leads nowhere. */
const placeOf = (id: string): string =>
  createHash('sha256').update(`place/${id}`).digest('base64url').slice(0, 12);

function open(response: ServerResponse): void {
  response.writeHead(200, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-store',
    // Some servers in front would otherwise collect everything first.
    'x-accel-buffering': 'no',
  });
}

const tell = (to: ServerResponse | null, event: string, data: string | number = ''): void =>
  void to?.write(`event: ${event}\ndata: ${data}\n\n`);

export class Rooms {
  private readonly rooms = new Map<string, Room>();
  private memory = 0;
  private readonly nameOf: (id: string) => string | null;

  /** `nameOf` tells what stands on the building of a computer. */
  constructor(nameOf: (id: string) => string | null = () => null) {
    this.nameOf = nameOf;
  }

  private enter(id: string): Room | null {
    const known = this.rooms.get(id);
    if (known) return known;
    if (this.rooms.size >= LIMITS.rooms) return null;
    const room: Room = { desk: null, watchers: new Set(), last: '' };
    this.rooms.set(id, room);
    return room;
  }

  private keep(room: Room, message: string): void {
    this.memory += message.length - room.last.length;
    room.last = message;
  }

  private tidy(id: string, room: Room): void {
    if (!room.desk || !room.watchers.size) this.keep(room, '');
    if (!room.desk && !room.watchers.size) this.rooms.delete(id);
  }

  /** The computer that shows its agents. False when the relay is full. */
  joinDesk(id: string, response: ServerResponse): boolean {
    const room = this.enter(id);
    if (!room) return false;
    // The same link on a second computer: the newer one wins, and the older one must not fight.
    tell(room.desk, 'replaced');
    room.desk?.end();
    room.desk = response;
    open(response);
    response.on('close', () => {
      if (room.desk !== response) return;
      room.desk = null;
      for (const watcher of room.watchers) tell(watcher, 'away');
      this.tidy(id, room);
    });
    tell(response, 'watching', room.watchers.size);
    return true;
  }

  joinWatcher(id: string, response: ServerResponse): boolean {
    const room = this.enter(id);
    if (!room || room.watchers.size >= LIMITS.watchers) return false;
    room.watchers.add(response);
    open(response);
    response.on('close', () => {
      room.watchers.delete(response);
      tell(room.desk, 'watching', room.watchers.size);
      this.tidy(id, room);
    });
    tell(response, 'city', this.neighboursOf(room));
    if (room.last) tell(response, 'shown', room.last);
    else if (!room.desk) tell(response, 'away');
    tell(room.desk, 'watching', room.watchers.size);
    return true;
  }

  /** False when there is no such computer, or no memory left. */
  show(id: string, message: string): boolean {
    const room = this.rooms.get(id);
    if (!room?.desk) return false;
    if (this.memory + message.length - room.last.length > LIMITS.memory) return false;
    if (!room.watchers.size) return true;
    this.keep(room, message);
    for (const watcher of room.watchers) {
      if (watcher.writableLength > LIMITS.behind) watcher.destroy();
      else tell(watcher, 'shown', message);
    }
    return true;
  }

  ask(id: string, message: string): boolean {
    const desk = this.rooms.get(id)?.desk;
    if (desk) tell(desk, 'ask', message);
    return Boolean(desk);
  }

  /** The other computers that show their agents here. Only the name that they chose, if any. */
  private neighboursOf(room: Room): string {
    const city: City = { self: '', others: [] };
    for (const [id, other] of this.rooms) {
      if (other === room) city.self = placeOf(id);
      else if (other.desk && city.others.length < LIMITS.neighbours) {
        city.others.push({ id: placeOf(id), name: this.nameOf(id) });
      }
    }
    return JSON.stringify(city);
  }

  /** Sends computers away whose account is gone. */
  sendAway(isWelcome: (id: string) => boolean): void {
    for (const [id, { desk }] of this.rooms) if (desk && !isWelcome(id)) desk.end();
  }

  /** Keeps the lines open where something in between closes quiet ones. */
  greet(): void {
    for (const room of this.rooms.values()) {
      room.desk?.write(': still there\n\n');
      if (!room.watchers.size) continue;
      const city = this.neighboursOf(room);
      for (const watcher of room.watchers) tell(watcher, 'city', city);
    }
  }
}
