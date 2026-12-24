import type { Kind, Verb } from '../../shared/types.ts';

const KINDS: Record<Verb, Kind> = {
  edit: 'write',
  read: 'read',
  search: 'read',
  web: 'read',
  git: 'read',
  test: 'test',
  types: 'test',
  lint: 'test',
  look: 'test',
  browser: 'test',
  build: 'run',
  install: 'run',
  serve: 'run',
  wait: 'run',
  commit: 'run',
  push: 'run',
  run: 'run',
  tool: 'run',
  think: 'think',
  plan: 'think',
  delegate: 'think',
  ask: 'rest',
  report: 'rest',
};

export const kindOf = (verb: Verb): Kind => KINDS[verb];
