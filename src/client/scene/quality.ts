// Keeps the number of pictures per second steady on every device. A slow one gets simpler shadows
// and fewer extras, and in the end an even 30 pictures per second, but never a blurred picture.

export interface Level {
  /** Share of the pixels of the screen, each way. See `sharpnessOf` for the limit. */
  sharpness: number;
  /** Pixels of the shadow map, and how many pictures it lasts. No size, no shadows. */
  shadowSize: number;
  shadowEvery: number;
  /** Birds, fireflies, and the trees far away. */
  hasExtras: boolean;
}

export const LEVELS: Level[] = [
  { sharpness: 1, shadowSize: 2048, shadowEvery: 2, hasExtras: true },
  { sharpness: 1, shadowSize: 1024, shadowEvery: 3, hasExtras: true },
  { sharpness: 0.8, shadowSize: 1024, shadowEvery: 4, hasExtras: true },
  { sharpness: 0.65, shadowSize: 1024, shadowEvery: 6, hasExtras: false },
  { sharpness: 0.65, shadowSize: 0, shadowEvery: 1, hasExtras: false },
];

/** What the settings offer. `auto` finds the best level by itself. */
export const GRAPHICS = ['auto', 'low', 'medium', 'high'] as const;
export type Graphics = (typeof GRAPHICS)[number];
const CHOSEN: Record<Exclude<Graphics, 'auto'>, number> = { low: 4, medium: 2, high: 0 };
const LAST = LEVELS.length - 1;

const FULL = 1000 / 60; // milliseconds for one picture
const PAUSE = 250; // longer than this, the tab was hidden
const SAMPLE = 40; // pictures
const LATE = 1.25;
const VERY_LATE = 2.2;
/** More than half of the pictures are late. Below that, something else keeps the computer busy. */
const MOSTLY = 1.4;
/** Milliseconds in which a change may stutter, and the first pictures of a new world. */
const SETTLE = { change: 1200, start: 6000 };
/** Half as many pictures is what everybody sees at once, so the first try to get out of it is soon. */
const PATIENCE = { half: 4000, first: 30_000, longest: 300_000, trial: 12_000 };

/** At least one pixel for every point of the page. Less than that is what looks blurred. */
export function sharpnessOf(level: Level, screen: number): number {
  const best = Math.min(screen, 2);
  return Math.max(best * level.sharpness, Math.min(best, 1));
}

function share(list: number[], part: number): number {
  return [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * part)] ?? FULL;
}

/** Day and night are scenes of their own. The second one starts with what the first one learnt. */
let learnt = 0;

export function createQuality(start = learnt) {
  /** The levels, and one more: the last level with half as many pictures. */
  let step = start;
  let [before, shownAt, quietUntil] = [0, 0, 0];
  let [slowRuns, steadySince, improvedAt] = [0, 0, -Infinity];
  let patience = PATIENCE.first;
  /** Where it was before it became slow, and until when it is left alone. */
  let [fellFrom, heldUntil]: [number | null, number] = [null, 0];
  let chosen: number | null = null;
  let [beats, shown]: [number[], number[]] = [[], []];

  /** Fast screens show every second or third beat, so that all pictures stay equally long. */
  const target = (): number => {
    const beat = beats.length < 20 ? FULL : Math.min(share(beats, 0.2), FULL);
    const full = Math.max(Math.round(FULL / beat), 1) * beat;
    return step === LEVELS.length ? full * 2 : full;
  };

  const change = (to: number, now: number): void => {
    step = Math.min(Math.max(to, 0), LEVELS.length);
    learnt = step;
    [slowRuns, steadySince, quietUntil] = [0, now, now + SETTLE.change];
  };

  const judge = (now: number): void => {
    const [lateness, typical] = [share(shown, 0.8) / target(), share(shown, 0.5) / target()];
    shown = [];
    if (now < quietUntil || now < heldUntil || chosen !== null) return;
    if (lateness > LATE) {
      steadySince = now;
      slowRuns += 1;
      if (slowRuns < 2 || step === LEVELS.length) return;
      // It was better before: wait longer until the next try.
      const isFailedTrial = now - improvedAt < PATIENCE.trial;
      if (isFailedTrial) patience = Math.min(patience * 4, PATIENCE.longest);
      if (step === LAST && typical < MOSTLY) {
        // Simple pictures are late as well, but most are not. So it is not the pictures.
        heldUntil = now + patience;
        change(fellFrom ?? 0, now);
        fellFrom = null;
        return;
      }
      fellFrom ??= step;
      change(
        step === LAST ? LEVELS.length : Math.min(step + (lateness > VERY_LATE ? 2 : 1), LAST),
        now,
      );
      return;
    }
    [slowRuns, fellFrom] = [0, null];
    const isHalf = step === LEVELS.length && patience === PATIENCE.first;
    if (step === 0 || now - steadySince < (isHalf ? PATIENCE.half : patience)) return;
    improvedAt = now;
    change(step - 1, now);
  };

  return {
    level: (): Level => LEVELS[chosen ?? Math.min(step, LAST)]!,
    /** What somebody chose stays as it is, however slow it may be. */
    choose: (graphics: Graphics): void => {
      const next = graphics === 'auto' ? null : CHOSEN[graphics];
      if (next !== chosen) [step, chosen] = [0, next];
    },
    /** Called with every beat of the screen. Tells whether to draw a picture this time. */
    isDue: (now: number): boolean => {
      const beat = now - before;
      before = now;
      if (beat <= 0 || beat > PAUSE) {
        const settle = shownAt ? SETTLE.change : SETTLE.start;
        [shown, shownAt, slowRuns, quietUntil] = [[], now, 0, now + settle];
        steadySince = now;
        return true;
      }
      beats = [...beats.slice(-59), beat];
      const wait = Math.min(share(beats, 0.2), FULL) / 2;
      if (now - shownAt < target() - wait) return false;
      shown.push(now - shownAt);
      shownAt = now;
      if (shown.length >= SAMPLE) judge(now);
      return true;
    },
  };
}
