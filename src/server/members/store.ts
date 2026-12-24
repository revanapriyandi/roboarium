// Who has an account, in one file. Neither addresses nor tokens of others are in it.
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import type { ProviderId } from '../../shared/account.ts';
import type { Person } from './providers.ts';

export interface Account {
  id: string;
  name: string;
  building: string | null;
  room: string | null;
}

const MONTH = 30 * 24 * 60 * 60_000;
const hashOf = (token: string): string => createHash('sha256').update(token).digest('base64url');

/** `folder` is left out in tests, and everything is forgotten afterwards. */
export async function createStore(folder?: string) {
  // Only here, as Node still warns about it, and nobody at home needs it.
  const { DatabaseSync } = await import('node:sqlite');
  if (folder) mkdirSync(folder, { recursive: true, mode: 0o700 });
  const base = new DatabaseSync(folder ? join(folder, 'accounts.db') : ':memory:');
  base.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      subject TEXT NOT NULL,
      name TEXT NOT NULL,
      building TEXT,
      room TEXT UNIQUE,
      made_at INTEGER NOT NULL,
      UNIQUE (provider, subject)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY,
      account TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
      ends_at INTEGER NOT NULL
    ) STRICT;
  `);
  const about = 'accounts.id, accounts.name, accounts.building, accounts.room';
  const enter = base.prepare(`
    INSERT INTO accounts (id, provider, subject, name, made_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (provider, subject) DO UPDATE SET name = excluded.name
    RETURNING id`);
  const open = base.prepare('INSERT INTO sessions (hash, account, ends_at) VALUES (?, ?, ?)');
  const tidy = base.prepare('DELETE FROM sessions WHERE ends_at < ?');
  const find = base.prepare(`
    SELECT ${about} FROM sessions JOIN accounts ON accounts.id = sessions.account
    WHERE hash = ? AND ends_at > ?`);
  const close = base.prepare('DELETE FROM sessions WHERE hash = ?');
  const name = base.prepare('UPDATE accounts SET building = ? WHERE id = ?');
  const leave = base.prepare('UPDATE accounts SET room = NULL WHERE room = ? AND id <> ?');
  const move = base.prepare('UPDATE accounts SET room = ? WHERE id = ?');
  const owner = base.prepare('SELECT building FROM accounts WHERE room = ?');
  const remove = base.prepare('DELETE FROM accounts WHERE id = ?');

  return {
    /** Gives the token of a new session. Only its hash is kept. */
    signIn: (provider: ProviderId, { subject, name: called }: Person, now: number): string => {
      const id = randomBytes(12).toString('base64url');
      const { id: account } = enter.get(id, provider, subject, called, now) as { id: string };
      const token = randomBytes(32).toString('base64url');
      tidy.run(now);
      open.run(hashOf(token), account, now + MONTH);
      return token;
    },
    signOut: (token: string): void => void close.run(hashOf(token)),
    find: (token: string, now: number): Account | null =>
      (find.get(hashOf(token), now) as unknown as Account | undefined) ?? null,
    nameBuilding: (id: string, building: string): void => void name.run(building, id),
    /** A computer belongs to one building. The last one that asked for it has it. */
    moveIn: (id: string, room: string): void => {
      leave.run(room, id);
      move.run(room, id);
    },
    /** Whether somebody with an account brought this computer in. */
    hasRoom: (room: string): boolean => owner.get(room) !== undefined,
    /** What stands on the building of this computer. */
    buildingOf: (room: string): string | null =>
      (owner.get(room) as { building: string | null } | undefined)?.building ?? null,
    /** Also out of the files on the disk, as the page about data promises. */
    remove: (id: string): void => {
      remove.run(id);
      base.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    },
    close: (): void => base.close(),
  };
}

export type Store = Awaited<ReturnType<typeof createStore>>;
