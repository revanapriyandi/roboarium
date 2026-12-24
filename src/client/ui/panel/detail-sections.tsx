import type { AgentDetail } from '../../../shared/types.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Icon } from '../icon.tsx';
import { StepList } from './step-list.tsx';

const MARKS = { done: 'done', doing: 'edit', todo: 'wait' } as const;

export function DetailSections({ detail }: { detail: AgentDetail }) {
  const { t } = useLanguage();
  const { todos, steps, files, brief } = detail;
  return (
    <div className="sections">
      {todos.length > 0 && (
        <details open>
          <summary>{t('panel.todos')}</summary>
          <ul className="todos">
            {todos.map(({ text, state }, i) => (
              <li key={i} data-state={state}>
                <Icon name={MARKS[state]} size={16} />
                {text}
              </li>
            ))}
          </ul>
        </details>
      )}
      {steps.length > 0 && (
        <details open>
          <summary>{t('panel.steps')}</summary>
          <StepList steps={steps} />
        </details>
      )}
      {files.length > 0 && (
        <details>
          <summary>
            {t('panel.files')} ({files.length})
          </summary>
          <ul className="files">
            {files.map(({ path, full, count }) => (
              <li key={full} title={full}>
                <span>{path}</span>
                <small>{t('panel.times', { count })}</small>
              </li>
            ))}
          </ul>
        </details>
      )}
      {brief && (
        <details>
          <summary>{t('panel.brief')}</summary>
          <p className="brief">{brief}</p>
        </details>
      )}
    </div>
  );
}
