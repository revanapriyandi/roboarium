// Movement without a jolt: it starts softly, ends softly, and never swings past its goal.
export interface Spring {
  at: number;
  speed: number;
}

export const springAt = (at: number): Spring => ({ at, speed: 0 });

/** One step towards `wish`, also when that moves on the way. A higher `rate` gets there sooner. */
export function pull(spring: Spring, wish: number, rate: number, passed: number): number {
  const gap = spring.at - wish;
  const push = (spring.speed + rate * gap) * passed;
  const fade = Math.exp(-rate * passed);
  spring.speed = (spring.speed - rate * push) * fade;
  spring.at = wish + (gap + push) * fade;
  return spring.at;
}
