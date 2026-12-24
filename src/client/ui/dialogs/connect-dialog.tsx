import { api } from '../../data/api.ts';
import { useAction } from '../../data/use-action.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Dialog } from './dialog.tsx';

/** Changes the settings of Claude Code, so it says exactly what happens before it does. */
export function ConnectDialog({ isOn, onClose }: { isOn: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const { isBusy, error, run } = useAction();
  return (
    <Dialog title={t('connect.title')} onClose={onClose}>
      <p>
        <strong>{t(isOn ? 'connect.isOn' : 'connect.isOff')}</strong>
      </p>
      <p>{t('connect.text')}</p>
      <p>{t('connect.backup')}</p>
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className={isOn ? 'button' : 'button primary'}
        disabled={isBusy}
        onClick={() => void run(() => api.connect(!isOn))}
      >
        {t(isOn ? 'connect.off' : 'connect.on')}
      </button>
    </Dialog>
  );
}
