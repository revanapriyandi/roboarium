import { motion } from 'motion/react';
import { useState } from 'react';

import { useLanguage } from '../i18n/language.tsx';

type Lockable = ScreenOrientation & { lock?: (to: 'landscape') => Promise<void> };

/** A phone can only be turned by the page while the page fills the screen. */
async function turn(): Promise<void> {
  await document.documentElement.requestFullscreen();
  await (screen.orientation as Lockable).lock?.('landscape');
}

/** For a phone that is held upright: wide is better, and how to get there. */
export function TurnHint() {
  const { t } = useLanguage();
  const [isGone, setIsGone] = useState(false);
  if (isGone) return null;
  return (
    <motion.section
      className="turn-hint"
      aria-label={t('turn.title')}
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
    >
      <span className="turn-phone" aria-hidden="true" />
      <div>
        <strong>{t('turn.title')}</strong>
        <p>{t('turn.text')}</p>
      </div>
      {document.fullscreenEnabled && (
        <button
          type="button"
          className="button primary"
          // Where a phone cannot do it, its owner still can.
          onClick={() => void turn().catch(() => setIsGone(true))}
        >
          {t('turn.now')}
        </button>
      )}
      <button type="button" className="button" onClick={() => setIsGone(true)}>
        {t('turn.stay')}
      </button>
    </motion.section>
  );
}
