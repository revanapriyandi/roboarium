// Noise that goes on without a seam when it is laid next to itself. It is worked out once, as a
// picture, and then only looked up: that is many times faster than to work it out for every point.
import { dice } from './dice.ts';

export const SIZE = 256;

const soft = (share: number): number => share * share * (3 - 2 * share);

/** From 0 for the darkest to 1 for the brightest, whatever it was before. */
function stretch(values: Float32Array): Float32Array {
  let [least, most] = [Infinity, -Infinity];
  for (const value of values) [least, most] = [Math.min(least, value), Math.max(most, value)];
  return values.map((value) => (value - least) / (most - least));
}

/** Large shapes with smaller ones on them, as in clouds. `count` is how many of the large ones. */
function billowsOf(count: number, seed: number, depth: number): Float32Array {
  const random = dice(seed);
  const values = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < depth; i++) {
    const across = count * 2 ** i;
    const corners = Float32Array.from({ length: across * across }, random);
    const [weight, step] = [0.5 ** i, across / SIZE];
    for (let y = 0; y < SIZE; y++) {
      const low = Math.floor(y * step);
      const up = soft(y * step - low);
      const [row, next] = [low * across, ((low + 1) % across) * across];
      for (let x = 0; x < SIZE; x++) {
        const left = Math.floor(x * step);
        const right = (left + 1) % across;
        const way = soft(x * step - left);
        const below = corners[row + left]! * (1 - way) + corners[row + right]! * way;
        const above = corners[next + left]! * (1 - way) + corners[next + right]! * way;
        values[y * SIZE + x]! += (below * (1 - up) + above * up) * weight;
      }
    }
  }
  return stretch(values);
}

/** Round grains next to each other, brightest in their middle. */
function grainsOf(count: number, seed: number): Float32Array {
  const random = dice(seed);
  const spots = Array.from({ length: count * count }, () => [random(), random()] as const);
  const values = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < values.length; i++) {
    const [x, y] = [((i % SIZE) / SIZE) * count, (Math.floor(i / SIZE) / SIZE) * count];
    const [left, low] = [Math.floor(x), Math.floor(y)];
    let closest = 4;
    for (let k = 0; k < 9; k++) {
      const [a, b] = [left + (k % 3) - 1, low + Math.floor(k / 3) - 1];
      const [right, up] = spots[((b + count) % count) * count + ((a + count) % count)]!;
      const [wide, high] = [a + 0.15 + right * 0.7 - x, b + 0.15 + up * 0.7 - y];
      closest = Math.min(closest, wide * wide + high * high);
    }
    values[i] = 1 - Math.sqrt(closest);
  }
  return stretch(values);
}

export interface Noise {
  large: Float32Array;
  small: Float32Array;
  flakes: Float32Array;
}

let known: Noise | null = null;

export function noise(): Noise {
  known ??= { large: billowsOf(4, 11, 5), small: billowsOf(10, 23, 4), flakes: grainsOf(13, 31) };
  return known;
}

/** At this place of the picture, in points, however far outside of it. */
export const at = (values: Float32Array, x: number, y: number): number =>
  values[(Math.floor(y) & (SIZE - 1)) * SIZE + (Math.floor(x) & (SIZE - 1))]!;
