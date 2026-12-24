import { useEffect, useState } from 'react';

import { type Emote, EMOTES } from '../../shared/city.ts';
import { useLanguage } from '../i18n/language.tsx';
import { MOVES } from '../scene/emotes.ts';
import { Icon } from './icon.tsx';

/** Shaking hands needs somebody else, and is offered next to them. */
const ALONE = EMOTES.filter((name) => name !== 'shake');

/** What one can say without words. `openedAt` changes with the key that opens it. */
export function EmoteBar({
  openedAt,
  onShow,
}: {
  openedAt: number;
  onShow: (name: Emote) => void;
}) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    if (openedAt) setIsOpen((was) => !was);
  }, [openedAt]);
  return (
    <div className="emotes">
      {isOpen &&
        ALONE.map((name, i) => (
          <button
            key={name}
            type="button"
            className="emote"
            style={{ animationDelay: `${i * 35}ms` }}
            aria-label={t(`emote.${name}`)}
            title={t(`emote.${name}`)}
            onClick={() => {
              setIsOpen(false);
              onShow(name);
            }}
          >
            <Icon name={MOVES[name].icon} size={22} />
          </button>
        ))}
      <button
        type="button"
        className="emote is-main"
        aria-expanded={isOpen}
        aria-label={t('emote.title')}
        title={t('emote.title')}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Icon name={isOpen ? 'close' : 'smile'} size={22} />
      </button>
    </div>
  );
}
