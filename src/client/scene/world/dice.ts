/** The same way every time, so that the world looks the same after a reload. */
export function dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state & 0xffff) / 0x10000;
  };
}
