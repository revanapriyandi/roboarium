import type { Agent } from '../../shared/types.ts';
import { useLanguage } from '../i18n/language.tsx';

/** Shown when the visitor stands next to a robot. The key does the same as a click. */
export function TalkPrompt({ agent, onTalk }: { agent: Agent; onTalk: () => void }) {
  const { t } = useLanguage();
  const isTouch = matchMedia('(pointer: coarse)').matches;
  return (
    <button type="button" className="talk-prompt" aria-keyshortcuts="E" onClick={onTalk}>
      {!isTouch && <kbd>E</kbd>}
      {t('walk.talk', { name: agent.name })}
    </button>
  );
}
