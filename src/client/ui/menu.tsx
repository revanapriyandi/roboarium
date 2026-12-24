import type { ReactNode } from 'react';

import { useLanguage } from '../i18n/language.tsx';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-shapes.ts';

const ID = 'more';

interface ItemProps {
  icon: IconName;
  label: string;
  /** The key that does the same. */
  shortcut?: string;
  onClick: () => void;
}

export function MenuItem({ icon, label, shortcut, onClick }: ItemProps) {
  return (
    <button type="button" className="menu-item" onClick={onClick}>
      <Icon name={icon} />
      <span>{label}</span>
      {shortcut && <kbd>{shortcut}</kbd>}
    </button>
  );
}

/** Everything that is needed now and then. The browser closes it with Escape or a click elsewhere. */
export function Menu({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <>
      <button
        type="button"
        className="icon-button"
        aria-label={t('bar.more')}
        title={t('bar.more')}
        popoverTarget={ID}
      >
        <Icon name="more" />
      </button>
      <div
        id={ID}
        popover="auto"
        className="menu"
        onClick={({ currentTarget }) => currentTarget.hidePopover()}
      >
        {children}
      </div>
    </>
  );
}
