import type { Permit } from '../../../shared/types.ts';
import { api } from '../../data/api.ts';
import { useAction } from '../../data/use-action.ts';
import { useLanguage } from '../../i18n/language.tsx';

export function PermitBox({ agentId, permit }: { agentId: string; permit: Permit }) {
  const { t } = useLanguage();
  const { isBusy, error, run } = useAction();
  const answer = (choice: 'allow' | 'deny') => () =>
    void run(() => api.permit(agentId, permit.id, choice));
  return (
    <section className="permit">
      <h3>{t('permit.title')}</h3>
      {permit.command && <pre>{permit.command}</pre>}
      {permit.canAnswer ? (
        <div className="row">
          <button type="button" className="button" disabled={isBusy} onClick={answer('deny')}>
            {t('permit.deny')}
          </button>
          <button
            type="button"
            className="button primary"
            disabled={isBusy}
            onClick={answer('allow')}
          >
            {t('permit.allow')}
          </button>
        </div>
      ) : (
        <p>{t('permit.window')}</p>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
