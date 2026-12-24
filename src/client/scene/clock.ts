// The beat of the world: once for every picture.

/** After the tab was hidden, the world goes on where it was and does not jump. */
const LONGEST_STEP = 0.05; // seconds

/** Gives the way to stop it. `onBeat` hears how many seconds passed. */
export function startClock(
  isDue: (now: number) => boolean,
  onBeat: (passed: number) => void,
): () => void {
  let [before, frame] = [performance.now(), 0];
  const beat = (now: number): void => {
    frame = requestAnimationFrame(beat);
    if (!isDue(now)) return;
    // The first beat of a new page can lie before the time at which the scene was made.
    const passed = Math.min(Math.max(now - before, 0) / 1000, LONGEST_STEP);
    before = now;
    onBeat(passed);
  };
  frame = requestAnimationFrame(beat);
  return () => cancelAnimationFrame(frame);
}
