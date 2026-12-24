// Lightning far away: a soft light in the clouds, now and then, at the same moment for everybody.
const EVERY = 7; // seconds
const FADE = 0.45;

/** From 0 to 1. Rises and fades softly, and never flickers, which would be bad for some people. */
export function flashAt(time: number): number {
  const turn = Math.floor(time / EVERY);
  const mix = Math.imul(turn ^ (turn >>> 7), 0x2c1b3c6d) >>> 0;
  // Two of three times.
  if (mix % 3 === 0) return 0;
  const since = (time % EVERY) - 1 - (mix % 40) / 10;
  if (since < 0) return 0;
  return Math.min(since / 0.08, 1) * Math.exp(-since / FADE);
}
