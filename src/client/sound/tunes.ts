// What the short sounds are made of. Notes instead of files: nothing to load, and nothing to license.

export interface Note {
  /** In hertz, and where it glides to. */
  pitch: number;
  to?: number;
  /** In seconds, from the start of the tune. */
  at: number;
  long: number;
  /** From 0 to 1. */
  loud: number;
  shape?: OscillatorType;
}

const run = (pitches: number[], gap: number, about: Omit<Note, 'pitch' | 'at'>): Note[] =>
  pitches.map((pitch, i) => ({ pitch, at: i * gap, ...about }));

/** A tone with a second one far above it, as from a small bell. */
const bell = (pitch: number, at: number, loud: number, long = 0.9): Note[] => [
  { pitch, at, long, loud },
  { pitch: pitch * 2.76, at, long: long * 0.4, loud: loud * 0.25 },
];

export const TUNES = {
  /** The city opens. */
  enter: [
    ...run([196, 293.7, 392], 0, { long: 2.6, loud: 0.12, shape: 'triangle' }),
    ...run([392, 493.9, 587.3, 784, 987.8], 0.11, { long: 1.5, loud: 0.16, shape: 'triangle' }),
    ...bell(1568, 0.62, 0.08, 1.8),
  ],
  /** An agent needs you. The only one that asks for attention. */
  ask: [...bell(880, 0, 0.3), ...bell(1174.7, 0.16, 0.3, 1.2)],
  /** An agent is done. */
  done: [...bell(783.99, 0, 0.16, 0.6), ...bell(1046.5, 0.1, 0.16)],
  open: [{ pitch: 420, to: 700, at: 0, long: 0.13, loud: 0.13 }],
  close: [{ pitch: 620, to: 380, at: 0, long: 0.12, loud: 0.1 }],
  tap: [{ pitch: 1250, to: 900, at: 0, long: 0.035, loud: 0.07 }],
  send: [
    { pitch: 520, to: 1180, at: 0, long: 0.17, loud: 0.13 },
    { pitch: 1480, at: 0.12, long: 0.16, loud: 0.07 },
  ],
  /** The lift is there. */
  lift: [...bell(1318.5, 0, 0.2), ...bell(1046.5, 0.24, 0.18, 1.2)],
  scan: run([1760, 1760], 0.17, { long: 0.07, loud: 0.09, shape: 'square' }),
  welcome: run([659.3, 830.6, 987.8], 0.085, { long: 0.35, loud: 0.15, shape: 'triangle' }),
  refuse: run([207.7, 155.6], 0.17, { long: 0.24, loud: 0.16, shape: 'sawtooth' }),
} satisfies Record<string, Note[]>;

export type Tune = keyof typeof TUNES;
