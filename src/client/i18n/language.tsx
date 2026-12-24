import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { en, type TextKey } from './en.ts';
import { id } from './id.ts';

// To add a language: copy en.ts, translate it, and name it here.
const LANGUAGES = { en, id };
type Language = keyof typeof LANGUAGES;

const KEY = 'roboarium.language';

export type Translate = (key: TextKey, values?: Record<string, string | number>) => string;

interface Shared {
  t: Translate;
  toggle: () => void;
}

const Context = createContext<Shared | null>(null);

function firstLanguage(): Language {
  const chosen = localStorage.getItem(KEY) ?? navigator.language.slice(0, 2);
  return chosen in LANGUAGES ? (chosen as Language) : 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(firstLanguage);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const shared = useMemo<Shared>(
    () => ({
      t: (key, values = {}) =>
        LANGUAGES[language][key].replace(/\{(\w+)\}/g, (_, name: string) =>
          String(values[name] ?? ''),
        ),
      toggle: () => {
        const next = language === 'en' ? 'id' : 'en';
        localStorage.setItem(KEY, next);
        setLanguage(next);
      },
    }),
    [language],
  );
  return <Context value={shared}>{children}</Context>;
}

export function useLanguage(): Shared {
  const shared = useContext(Context);
  if (!shared) throw new Error('useLanguage needs a LanguageProvider');
  return shared;
}
