// Everything that can be heard, made in the browser. A page may only sound after somebody has
// clicked or pressed a key, so until then all of it is silent.
import { type Around, createAir } from './air.ts';
import { type Note, type Tune, TUNES } from './tunes.ts';

/** Seconds. The rain and the hum are the same noise again and again. */
const NOISE = 4;

export interface Sound {
  /** From 0 to 1. Nothing at all is computed at 0. */
  setVolume: (volume: number) => void;
  play: (tune: Tune) => void;
  /** One foot on the ground, or both after a jump. `loud` goes from 0 to 1. */
  step: (loud: number, isInside: boolean) => void;
  /** Can be called in every picture. */
  air: (around: Around) => void;
}

function noiseOf(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate * NOISE, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function start() {
  const context = new AudioContext();
  const [out, limit] = [context.createGain(), context.createDynamicsCompressor()];
  out.connect(limit).connect(context.destination);
  const noise = noiseOf(context);
  return { context, out, noise, air: createAir(context, out, noise) };
}

function createSound(): Sound {
  let volume = 0;
  let engine: ReturnType<typeof start> | null = null;
  let heard = 0;

  const wake = (): void => {
    if (!volume || !('AudioContext' in window)) return;
    if (!engine && navigator.userActivation?.hasBeenActive === false) return;
    engine ??= start();
    engine.out.gain.setTargetAtTime(volume, engine.context.currentTime, 0.05);
    if (engine.context.state === 'suspended') void engine.context.resume();
  };
  for (const event of ['pointerdown', 'keydown'] as const) {
    window.addEventListener(event, wake, { capture: true });
  }
  // The city falls silent with the page out of sight. An agent that needs somebody still calls.
  document.addEventListener('visibilitychange', () => (heard = 0));

  const strike = ({ context, out }: NonNullable<typeof engine>, note: Note): void => {
    const { pitch, to, at, long, loud, shape = 'sine' } = note;
    const from = context.currentTime + 0.01 + at;
    const [tone, gain] = [context.createOscillator(), context.createGain()];
    tone.type = shape;
    tone.frequency.setValueAtTime(pitch, from);
    if (to) tone.frequency.exponentialRampToValueAtTime(to, from + long);
    gain.gain.setValueAtTime(0, from);
    gain.gain.linearRampToValueAtTime(loud, from + Math.min(0.012, long / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, from + long);
    tone.connect(gain).connect(out);
    tone.start(from);
    tone.stop(from + long + 0.02);
  };

  return {
    setVolume: (next) => {
      volume = next;
      if (engine && !next) {
        // Saves the battery as well.
        void engine.context.suspend();
      } else wake();
    },
    play: (tune) => {
      wake();
      if (engine && volume) for (const note of TUNES[tune]) strike(engine, note);
    },
    step: (loud, isInside) => {
      if (!engine || !volume) return;
      const { context, out, noise } = engine;
      const now = context.currentTime;
      const [source, filter, gain] = [
        context.createBufferSource(),
        context.createBiquadFilter(),
        context.createGain(),
      ];
      source.buffer = noise;
      // No two steps are the same. Wood sounds brighter than the street.
      [filter.type, filter.Q.value] = ['bandpass', 0.9];
      filter.frequency.value = (isInside ? 520 : 300) * (0.85 + Math.random() * 0.3);
      gain.gain.setValueAtTime(loud * 0.34, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      source.connect(filter).connect(gain).connect(out);
      source.start(now, Math.random() * (NOISE - 0.2), 0.1);
    },
    air: (around) => {
      if (!engine || !volume) return;
      // Ten times a second is more than anybody hears.
      const now = performance.now();
      if (now - heard < 100) return;
      heard = now;
      engine.air(around);
    },
  };
}

/** One for the whole page, also when the scene is made anew. */
export const sound = createSound();
