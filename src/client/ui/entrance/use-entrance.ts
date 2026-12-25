import { useEffect, useState } from 'react';

import { loadVisitor } from '../../scene/visitor.ts';
import { SIGNED } from '../../data/members.ts';

/** Loading, a word to somebody who has just signed in or is new here, the curtain, and the city. */
export type Phase = 'load' | 'signed' | 'meet' | 'open' | 'done';

const TICK = 30;
/** Milliseconds. Whatever is missing by then, nobody waits any longer. */
const PATIENCE = 9000;
/** The page stands still while the city is built. So first the curtain gets time to move. */
const FIRST = 1500;
const [SIGNED_FOR, CURTAIN, GREETING] = [2100, 1300, 6500];

interface Given {
  /** The server has said who is there. */
  hasAnswer: boolean;
  /** The first picture of the city was drawn. */
  hasCity: boolean;
  hasAccount: boolean;
  /** Somebody inside of the building who has no profile yet. */
  isNew: boolean;
}

/** `percent` is what has really been loaded, only that it climbs evenly. */
export function useEntrance({ hasAnswer, hasCity, hasAccount, isNew }: Given) {
  const [phase, setPhase] = useState<Phase>('load');
  const [percent, setPercent] = useState(0);
  const [isLate, setIsLate] = useState(false);
  const [hasWaited, setHasWaited] = useState(false);
  const [hasFonts, setHasFonts] = useState(false);
  const [hasBody, setHasBody] = useState(false);
  const [isGreeting, setIsGreeting] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsLate(true), PATIENCE);
    const first = setTimeout(() => setHasWaited(true), FIRST);
    void document.fonts.ready.then(() => setHasFonts(true));
    loadVisitor().then(
      () => setHasBody(true),
      () => setHasBody(true),
    );
    return () => {
      clearTimeout(timer);
      clearTimeout(first);
    };
  }, []);
  const missing = isLate
    ? []
    : (
        [
          ['fonts', hasFonts],
          ['answer', hasAnswer],
          ['body', hasBody],
          ['city', hasCity],
        ] as const
      ).filter(([, isThere]) => !isThere);
  const goal = 100 - missing.length * 24;

  useEffect(() => {
    if (phase !== 'load' || percent >= goal) return undefined;
    const timer = setTimeout(
      // At the end nobody has to wait for a number.
      () =>
        setPercent((was) =>
          Math.min(was + Math.max((goal - was) / 14, goal === 100 ? 2.6 : 0.8), goal),
        ),
      TICK,
    );
    return () => clearTimeout(timer);
  }, [phase, percent, goal]);

  const isLoaded = percent >= 100;
  useEffect(() => {
    if (!isLoaded) return undefined;
    const next: Partial<Record<Phase, [Phase, number]>> = {
      load: [
        sessionStorage.getItem(SIGNED) && hasAccount ? 'signed' : isNew ? 'meet' : 'open',
        260,
      ],
      signed: [isNew ? 'meet' : 'open', SIGNED_FOR],
      open: ['done', CURTAIN],
    };
    const [to, after] = next[phase] ?? [];
    if (phase !== 'load') sessionStorage.removeItem(SIGNED);
    if (!to) return undefined;
    const timer = setTimeout(() => setPhase(to), after);
    return () => clearTimeout(timer);
  }, [phase, isLoaded, hasAccount, isNew]);
  const isOpen = phase === 'open' || phase === 'done';
  useEffect(() => {
    if (!isOpen) return undefined;
    const start = setTimeout(() => setIsGreeting(true), 900);
    const end = setTimeout(() => setIsGreeting(false), GREETING);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [isOpen]);
  return {
    phase,
    percent: Math.round(percent),
    missing: missing[0]?.[0] ?? null,
    isOpen,
    /** Now the city may take all of the computer for a moment. */
    canBuild: hasWaited || percent > 72,
    isGreeting,
    enter: () => setPhase('open'),
  };
}

export type Entrance = ReturnType<typeof useEntrance>;
