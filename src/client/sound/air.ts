// What one hears all the time: the hum of the city, rain, birds by day and crickets at night.

export interface Around {
  /** From 0 to 1. */
  rain: number;
  isInside: boolean;
  isDark: boolean;
  /** High above the city there is more wind, and nothing of the rest. From 0 to 1. */
  high: number;
}

const FADE = 0.6; // seconds
const HUM = { street: 0.05, inside: 0.016, high: 0.03 };
const RAIN = { street: 0.2, inside: 0.06 };
/** Seconds between two birds, and two crickets. */
const PAUSE = { bird: [2.5, 8], cricket: [0.9, 2.2] } as const;

const between = ([least, most]: readonly [number, number]): number =>
  least + Math.random() * (most - least);

export function createAir(context: AudioContext, out: AudioNode, noise: AudioBuffer) {
  /** Noise that goes on without an end, through a filter. */
  const stream = (type: BiquadFilterType, pitch: number, pace: number) => {
    const [source, filter, gain] = [
      context.createBufferSource(),
      context.createBiquadFilter(),
      context.createGain(),
    ];
    [source.buffer, source.loop, source.playbackRate.value] = [noise, true, pace];
    [filter.type, filter.frequency.value, gain.gain.value] = [type, pitch, 0];
    source.connect(filter).connect(gain).connect(out);
    source.start(0, Math.random() * noise.duration);
    return { filter, gain };
  };
  const [hum, rain] = [stream('lowpass', 210, 0.5), stream('lowpass', 6000, 1)];
  let next = context.currentTime + 2;

  /** Short tones, one after the other. */
  const chirp = (pitch: number, to: number, count: number, gap: number, loud: number): void => {
    const pan = context.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(out);
    for (let i = 0; i < count; i++) {
      const at = context.currentTime + 0.02 + i * gap;
      const [tone, gain] = [context.createOscillator(), context.createGain()];
      tone.frequency.setValueAtTime(pitch, at);
      tone.frequency.exponentialRampToValueAtTime(to, at + gap * 0.7);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(loud, at + gap * 0.2);
      gain.gain.linearRampToValueAtTime(0, at + gap * 0.75);
      tone.connect(gain).connect(pan);
      tone.start(at);
      tone.stop(at + gap);
      if (i === count - 1) tone.onended = () => pan.disconnect();
    }
  };

  return ({ rain: wet, isInside, isDark, high }: Around): void => {
    const now = context.currentTime;
    const glide = (value: AudioParam, to: number): void =>
      void value.setTargetAtTime(to, now, FADE);
    const low = isInside ? HUM.inside : HUM.street;
    glide(hum.gain.gain, low + (HUM.high - low) * high);
    glide(hum.filter.frequency, 210 + high * 260);
    glide(rain.gain.gain, wet * (isInside ? RAIN.inside : RAIN.street) * (1 - high * 0.7));
    // Through the glass only the low part of it comes in.
    glide(rain.filter.frequency, isInside ? 700 : 6000);
    if (now < next) return;
    next = now + between(isDark ? PAUSE.cricket : PAUSE.bird);
    if (isInside || wet > 0.1 || high > 0.5) return;
    if (isDark) return chirp(4300, 4200, 3, 0.055, 0.012);
    const pitch = 2300 + Math.random() * 1700;
    const count = 2 + Math.floor(Math.random() * 4);
    chirp(pitch, pitch * (0.75 + Math.random() * 0.6), count, 0.11, 0.022);
  };
}
