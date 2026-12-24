import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import type { Role } from '../../shared/team.ts';
import { en, type TextKey } from './en.ts';
import { id } from './id.ts';
import { NOTICE_TEXTS, type NoticeName, type NoticeText } from './notice.ts';
import { ROLE_TEXTS, type RoleText } from './roles.ts';

// To add a language: copy en.ts, translate it, and name it here.
const LANGUAGES = { en, id };
type Language = keyof typeof LANGUAGES;

const KEY = 'roboarium.language';

export type Translate = (key: TextKey, values?: Record<string, string | number>) => string;

interface Shared {
  t: Translate;
  /** About those who can be recruited. */
  roles: Record<Role, RoleText>;
  /** About data, and what everybody agrees to. */
  notices: Record<NoticeName, NoticeText>;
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
      roles: ROLE_TEXTS[language],
      notices: NOTICE_TEXTS[language],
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
