import type { Agent } from '../../../shared/types.ts';
import { useNow } from '../../data/use-now.ts';
import { actionText, duration } from '../../i18n/format.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Icon } from '../icon.tsx';

/** The step under way with its age, the to-do list so far, and the last test result. */
export function NowLine({ agent }: { agent: Agent }) {
  const { t } = useLanguage();
  const time = useNow();
  const { state, now, todos, tests, unread, isStopping, lastAt } = agent;
  const isWorking = state === 'working';
  return (
    <section className="now">
      <p className="now-action">
        <Icon name={isWorking ? now.verb : 'report'} />
        <strong>{isWorking ? actionText(now, t) : t(`state.${state}`)}</strong>
        <time>{duration(time - (isWorking ? now.since : lastAt))}</time>
      </p>
      {todos.total > 0 && (
        <div className="now-progress">
          <progress value={todos.done} max={todos.total} aria-hidden="true" />
          <span>{t('panel.progress', todos)}</span>
        </div>
      )}
      {tests && (
        <p className={tests.failed ? 'is-bad' : 'is-good'}>
          <Icon name={tests.failed ? 'close' : 'check'} size={16} />
          {t('panel.tests', { passed: tests.passed, failed: tests.failed })}
        </p>
      )}
      {isStopping && <p>{t('panel.stopping')}</p>}
      {unread > 0 && !isStopping && <p>{t('panel.unread')}</p>}
    </section>
  );
}
