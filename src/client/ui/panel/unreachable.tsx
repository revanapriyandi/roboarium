import type { ReactNode } from 'react';

import type { Reach } from '../../../shared/types.ts';
import { useLanguage } from '../../i18n/language.tsx';

interface Props {
  why: Reach['why'];
  error: string | null;
  onConnect: () => void;
  children: ReactNode;
}

/** Says why no message can be sent, and what helps. */
export function Unreachable({ why, error, onConnect, children }: Props) {
  const { t } = useLanguage();
  if (!why && !children) return null;
  return (
    <footer className="message">
      {why && <p>{t(`why.${why}`)}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="row">
        {children}
        {why === 'connect' && (
          <button type="button" className="button primary" onClick={onConnect}>
            {t('why.connectButton')}
          </button>
        )}
      </div>
    </footer>
  );
}
