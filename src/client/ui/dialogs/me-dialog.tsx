import { useState } from 'react';

import type { Me } from '../../../shared/account.ts';
import { members } from '../../data/members.ts';
import { useAction } from '../../data/use-action.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { NameBuilding } from '../arrival/name-building.tsx';
import { Dialog } from './dialog.tsx';

interface Props {
  me: Me;
  onMe: (me: Me) => void;
  onClose: () => void;
}

/** The account on this server. Those of the AI tools are in a dialog of their own. */
export function MeDialog({ me, onMe, onClose }: Props) {
  const { t } = useLanguage();
  const { isBusy, error, run } = useAction();
  const [isSure, setIsSure] = useState(false);
  const { account } = me;
  if (!account) return null;
  const out = async (work: () => Promise<Me>): Promise<void> => {
    if (await run(work)) location.replace('/');
  };
  return (
    <Dialog title={account.name} onClose={onClose}>
      <NameBuilding
        before={account.building ?? ''}
        onDone={(next) => {
          onMe(next);
          onClose();
        }}
      />
      {error && <p role="alert">{error}</p>}
      {isSure && <p role="status">{t('me.sure')}</p>}
      <div className="row">
        <button
          type="button"
          className="button danger"
          disabled={isBusy}
          onClick={() => (isSure ? void out(members.remove) : setIsSure(true))}
        >
          {t(isSure ? 'me.removeNow' : 'me.remove')}
        </button>
        <button
          type="button"
          className="button"
          disabled={isBusy}
          onClick={() => void out(members.leave)}
        >
          {t('me.leave')}
        </button>
      </div>
    </Dialog>
  );
}
