import { useEffect, useState } from 'react';

import { useLanguage } from '../i18n/language.tsx';
import { IconButton } from './icon-button.tsx';

/** Phones of Apple cannot do this for a page, so there the button is left out. */
export function FullscreenButton() {
  const { t } = useLanguage();
  const [isFull, setIsFull] = useState(Boolean(document.fullscreenElement));
  useEffect(() => {
    const follow = (): void => setIsFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', follow);
    return () => document.removeEventListener('fullscreenchange', follow);
  }, []);
  if (!document.fullscreenEnabled) return null;
  const toggle = (): Promise<void> =>
    isFull ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  return (
    <IconButton
      icon={isFull ? 'shrink' : 'expand'}
      label={t(isFull ? 'bar.shrink' : 'bar.expand')}
      onClick={() => void toggle().catch(() => undefined)}
    />
  );
}
