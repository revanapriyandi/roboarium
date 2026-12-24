// Reads what was added to a file since the last time. Transcripts only ever grow.
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';

const NEWLINE = 10;

export class Tail {
  private offset = 0;
  private rest = Buffer.alloc(0);
  readonly path: string;

  constructor(path: string) {
    this.path = path;
  }

  /** Whole new lines only; half a line waits for its other half. */
  read(): string[] {
    let file: number;
    try {
      file = openSync(this.path, 'r');
    } catch {
      return [];
    }
    try {
      const { size } = fstatSync(file);
      if (size < this.offset) [this.offset, this.rest] = [0, Buffer.alloc(0)];
      if (size === this.offset) return [];
      const fresh = Buffer.alloc(size - this.offset);
      const count = readSync(file, fresh, 0, fresh.length, this.offset);
      this.offset += count;
      const all = Buffer.concat([this.rest, fresh.subarray(0, count)]);
      const end = all.lastIndexOf(NEWLINE);
      this.rest = Buffer.from(all.subarray(end + 1));
      if (end < 0) return [];
      return all.subarray(0, end).toString('utf8').split('\n').filter(Boolean);
    } finally {
      closeSync(file);
    }
  }
}

export function parse(line: string): Record<string, any> | null {
  try {
    const value: unknown = JSON.parse(line);
    return value && typeof value === 'object' ? (value as Record<string, any>) : null;
  } catch {
    return null;
  }
}
