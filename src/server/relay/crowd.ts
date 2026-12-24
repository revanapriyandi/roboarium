// The people on the streets of the city. Kept in memory only, and gone with their page.
import { randomBytes } from 'node:crypto';
import type { ServerResponse } from 'node:http';

import { type Person, type Said, toStance, toWords } from '../../shared/city.ts';

export const CROWD = { people: 300, seen: 40, every: 150, behind: 512 * 1024 };

interface Visitor {
  id: string;
  name: string | null;
  response: ServerResponse;
  /** Null while somebody is in a building. */
  person: Person | null;
}

export class Crowd {
  /** By a secret that only their own page has, so that nobody moves somebody else. */
  private readonly visitors = new Map<string, Visitor>();
  private hasNews = false;
  private readonly timer = setInterval(() => this.tell(), CROWD.every);

  /** False when the city is full. */
  join(response: ServerResponse, name: string | null): boolean {
    if (this.visitors.size >= CROWD.people) return false;
    const [id, secret] = [9, 24].map((size) => randomBytes(size).toString('base64url'));
    this.visitors.set(secret!, { id: id!, name, response, person: null });
    response.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store',
      'x-accel-buffering': 'no',
    });
    response.on('close', () => {
      this.visitors.delete(secret!);
      this.hasNews = true;
    });
    response.write(`event: you\ndata: ${JSON.stringify({ id, secret })}\n\n`);
    this.hasNews = true;
    return true;
  }

  /** `stance` is null for somebody who went inside. False for a page that nobody knows. */
  move(secret: string, stance: unknown): boolean {
    const visitor = this.visitors.get(secret);
    if (!visitor) return false;
    const next = stance === null ? null : toStance(stance);
    visitor.person = next && { ...next, id: visitor.id, name: visitor.name };
    this.hasNews = true;
    return true;
  }

  /** Heard by all who stand around the same building. Gives the answer for the page. */
  say(secret: string, words: unknown): 204 | 400 | 404 | 409 {
    const visitor = this.visitors.get(secret);
    if (!visitor) return 404;
    const text = toWords(words);
    if (!text) return 400;
    // Whoever is at home would talk to nobody.
    if (!visitor.person) return 409;
    const said: Said = { id: visitor.id, name: visitor.name, text, at: Date.now() };
    for (const { person, response } of this.visitors.values()) {
      if (person?.near === visitor.person.near) {
        response.write(`event: said\ndata: ${JSON.stringify(said)}\n\n`);
      }
    }
    return 204;
  }

  // ponytail: everybody hears about the same few. By district, when a city gets crowded.
  private tell(): void {
    if (!this.hasNews) return;
    this.hasNews = false;
    const all = [...this.visitors.values()].flatMap(({ person }) => person ?? []);
    for (const { id, response } of this.visitors.values()) {
      if (response.writableLength > CROWD.behind) {
        response.destroy();
        continue;
      }
      const others = all.filter((one) => one.id !== id).slice(0, CROWD.seen);
      response.write(`event: people\ndata: ${JSON.stringify(others)}\n\n`);
    }
  }

  greet(): void {
    for (const { response } of this.visitors.values()) response.write(': still there\n\n');
  }

  close(): void {
    clearInterval(this.timer);
  }
}
