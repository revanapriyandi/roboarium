import type { Step } from '../../../shared/types.ts';
import { actionText, duration } from '../../i18n/format.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Icon } from '../icon.tsx';

function StepRow({ step }: { step: Step }) {
  const { t } = useLanguage();
  const { at, end, failed, verb, command, output } = step;
  const line = (
    <>
      <Icon name={verb} size={16} />
      <span>{actionText(step, t)}</span>
      {end !== undefined && <time>{duration(end - at)}</time>}
    </>
  );
  const className = failed ? 'step is-bad' : 'step';
  if (!command && !output) return <div className={className}>{line}</div>;
  return (
    <details>
      <summary className={className}>{line}</summary>
      {command && <pre>{command}</pre>}
      {output && <pre>{output}</pre>}
    </details>
  );
}

/** Newest first. A step with a command opens to show it and what it printed. */
export function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol className="steps">
      {[...steps].reverse().map((step) => (
        <li key={step.id}>
          <StepRow step={step} />
        </li>
      ))}
    </ol>
  );
}
