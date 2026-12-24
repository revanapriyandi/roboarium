/** So many per second for everyone, with a little more at once. */
export class Pace {
  private readonly left = new Map<string, { tokens: number; at: number }>();
  private readonly perSecond: number;
  private readonly atOnce: number;

  constructor(perSecond: number, atOnce: number) {
    [this.perSecond, this.atOnce] = [perSecond, atOnce];
  }

  allows(who: string, now: number): boolean {
    if (this.left.size > 20_000) this.forget(now);
    const { tokens, at } = this.left.get(who) ?? { tokens: this.atOnce, at: now };
    const have = Math.min(tokens + ((now - at) / 1000) * this.perSecond, this.atOnce);
    this.left.set(who, { tokens: have >= 1 ? have - 1 : have, at: now });
    return have >= 1;
  }

  /** Whoever has all tokens again is as good as new. */
  private forget(now: number): void {
    const full = (this.atOnce / this.perSecond) * 1000;
    for (const [who, { at }] of this.left) if (now - at > full) this.left.delete(who);
  }
}
