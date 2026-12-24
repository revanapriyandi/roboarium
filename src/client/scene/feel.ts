// From what an agent really does to where its robot stands, how it moves, and how it looks.
import type { Agent, Alert, Kind } from '../../shared/types.ts';
import type { IconName } from '../ui/icon-shapes.ts';
import type { Emotion } from './face.ts';
import type { PlaceName } from './places.ts';
import type { Mood } from './poses.ts';

export interface Feeling {
  /** What it does, wherever it stands. */
  kind: Kind;
  place: PlaceName;
  mood: Mood;
  emotion: Emotion;
  icon: IconName;
  /** `you`: it waits for you. `bad`: something is wrong. */
  tone: 'plain' | 'you' | 'bad' | 'good' | 'quiet';
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;

const AT_WORK: Record<Kind, [Mood, Emotion]> = {
  write: ['typing', 'focused'],
  read: ['watching', 'curious'],
  test: ['watching', 'focused'],
  run: ['typing', 'calm'],
  think: ['thinking', 'curious'],
  rest: ['thinking', 'calm'],
};

/** Where somebody works who finds no free desk. */
const STANDING: Record<Kind, [PlaceName, Mood]> = {
  write: ['think', 'checking'],
  read: ['read', 'reading'],
  test: ['run', 'checking'],
  run: ['run', 'checking'],
  think: ['think', 'thinking'],
  rest: ['think', 'thinking'],
};

export function withoutDesk(feeling: Feeling): Feeling {
  if (feeling.place !== 'desk') return feeling;
  const [place, mood] = STANDING[feeling.kind];
  return { ...feeling, place, mood };
}

const TROUBLE: Partial<Record<Alert['type'], [Emotion, IconName]>> = {
  loop: ['annoyed', 'again'],
  conflict: ['worried', 'clash'],
  silent: ['doubtful', 'wait'],
};

function atRest({ state, lastAt, limit }: Agent, now: number): Feeling {
  const quiet = now - lastAt;
  const rest = { kind: 'rest', place: 'rest', tone: 'quiet' } as const;
  if (limit) return { ...rest, mood: 'drooping', emotion: 'sleepy', icon: 'limit', tone: 'bad' };
  if (state === 'stopped') return { ...rest, mood: 'drooping', emotion: 'sad', icon: 'stop' };
  if (quiet > 10 * MINUTE) return { ...rest, mood: 'sleeping', emotion: 'sleepy', icon: 'sleep' };
  const emotion = quiet < 20 * SECOND ? 'happy' : 'confident';
  return { ...rest, mood: 'resting', emotion, icon: 'done', tone: 'good' };
}

export function feelingOf(agent: Agent, alerts: Alert[], now: number): Feeling {
  const { state, tests, readAt } = agent;
  const hasJustRead = readAt !== undefined && now - readAt < 5 * SECOND;
  if (state === 'asking') {
    return {
      kind: 'rest',
      place: 'front',
      mood: 'waving',
      emotion: 'curious',
      icon: 'ask',
      tone: 'you',
    };
  }
  if (state === 'idle' || state === 'done' || state === 'stopped') return atRest(agent, now);
  const isWatching = state === 'watching';
  const kind = isWatching ? 'think' : agent.now.kind;
  const [mood, usual] = AT_WORK[kind];
  const work = { kind, place: 'desk', mood } as const;
  const icon: IconName = isWatching ? 'delegate' : agent.now.verb;
  if (hasJustRead) return { ...work, emotion: 'surprised', icon: 'mail', tone: 'good' };
  const trouble = alerts
    .filter(({ agentIds }) => agentIds.includes(agent.id))
    .map(({ type }) => TROUBLE[type])
    .find(Boolean);
  if (trouble) return { ...work, emotion: trouble[0], icon: trouble[1], tone: 'bad' };
  if (tests && now - tests.at < 8 * SECOND) {
    const isGood = tests.failed === 0 && tests.passed > 0;
    if (isGood) return { ...work, emotion: 'happy', icon: 'check', tone: 'good' };
    if (tests.failed) return { ...work, emotion: 'worried', icon: 'close', tone: 'bad' };
  }
  return { ...work, emotion: usual, icon, tone: 'plain' };
}
