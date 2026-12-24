import { type ReactNode, useEffect, useRef } from 'react';

import { useLanguage } from '../../i18n/language.tsx';
import { IconButton } from '../icon-button.tsx';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** The dialog of the browser: it keeps the focus inside, and Escape closes it. */
export function Dialog({ title, onClose, children }: Props) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={onClose}
      onClick={({ target, currentTarget }) => target === currentTarget && onClose()}
    >
      <div className="dialog">
        <header>
          <h2>{title}</h2>
          <IconButton icon="close" label={t('panel.close')} onClick={onClose} />
        </header>
        {children}
      </div>
    </dialog>
  );
}
