// Looks at the agents a few times per second, and tells every open page what changed.
import type { ServerResponse } from 'node:http';

import type { RoomService } from '../room/room.ts';

const EVERY = 400;
const STILL_THERE = 20_000;

export class Live {
  private readonly pages = new Set<ServerResponse>();
  private last = '';
  private readonly room: RoomService;
  private readonly isDemo: boolean;

  constructor(room: RoomService, isDemo: boolean) {
    this.room = room;
    this.isDemo = isDemo;
    this.look();
    setInterval(() => this.look(), EVERY);
    setInterval(() => this.write(': still there\n\n'), STILL_THERE);
  }

  private look(): void {
    // Nobody watches and nobody waits: then once is enough to have something to show.
    if (this.last && !this.pages.size) return;
    const next = JSON.stringify(this.room.look(Date.now(), this.isDemo));
    if (next === this.last) return;
    this.last = next;
    this.write(`data: ${next}\n\n`);
  }

  /** At once, after something was sent from the room. */
  refresh(): void {
    this.look();
  }

  private write(text: string): void {
    for (const page of this.pages) page.write(text);
  }

  join(response: ServerResponse): void {
    response.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store',
      connection: 'keep-alive',
    });
    this.pages.add(response);
    response.on('close', () => this.pages.delete(response));
    response.write(`data: ${this.last}\n\n`);
    this.look();
  }
}
