import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { after, test } from 'node:test';

// Before anything looks for the folder of the user.
const home = mkdtempSync(join(tmpdir(), 'accounts-'));
[process.env.HOME, process.env.USERPROFILE] = [home, home];
delete process.env.CODEX_HOME;
delete process.env.CLAUDE_CONFIG_DIR;
after(() => rmSync(home, { recursive: true, force: true }));

const { Accounts } = await import('./accounts.ts');
const { environmentFor, KEEPERS } = await import('./keepers.ts');
const names = (homes: string[]): string[] => homes.map((path) => basename(path));

test('every tool has accounts of its own, and other folders are none', () => {
  assert.equal(homedir(), home);
  mkdirSync(join(home, '.codex-work', 'sessions'), { recursive: true });
  mkdirSync(join(home, '.codex-switcher'));
  mkdirSync(join(home, '.claude-work', 'projects'), { recursive: true });
  const accounts = new Accounts({});
  assert.deepEqual(names(accounts.homes('codex')), ['.codex', '.codex-work']);
  assert.deepEqual(names(accounts.homes('claude')), ['.claude', '.claude-work']);
  assert.deepEqual(accounts.homes('copilot'), []);
  // What is not installed is not offered, and gets no folder.
  assert.deepEqual(accounts.list(Date.now()), []);
  assert.throws(() => accounts.add('codex', 'Office'), /not installed/);
  assert.deepEqual(names(accounts.homes('codex')), ['.codex', '.codex-work']);
});

test('a task runs in the folder of its account, and the usual one stays unnamed', () => {
  const work = join(home, '.codex-work');
  assert.equal(environmentFor('codex', work).CODEX_HOME, work);
  assert.equal(environmentFor('codex', work).CLAUDE_CONFIG_DIR, undefined);
  assert.equal(environmentFor('codex', join(home, '.codex')), process.env);
  assert.equal(environmentFor('claude', join(home, '.claude')), process.env);
});

test('reads who is signed in from what the tools print', () => {
  const [claude, codex] = [KEEPERS.claude!, KEEPERS.codex!];
  assert.deepEqual(codex.read('', 'Logged in using ChatGPT\n'), { plan: 'ChatGPT', isReady: true });
  assert.equal(codex.read('Logged in using an API key - sk-…', '')?.plan, 'API key');
  assert.equal(codex.read('', 'WARNING: aliases\nNot logged in\n')?.isReady, false);
  assert.equal(codex.read('', 'error: no such command'), null);
  const answer = { loggedIn: true, email: 'ada@example.org', subscriptionType: 'max' };
  const about = { name: 'ada@example.org', plan: 'max', isReady: true };
  assert.deepEqual(claude.read(JSON.stringify(answer), ''), about);
  assert.equal(claude.read('{"loggedIn":false}', '')?.isReady, false);
  assert.equal(claude.read('Something else', ''), null);
});
