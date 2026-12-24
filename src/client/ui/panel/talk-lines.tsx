import type { AgentDetail } from '../../../shared/types.ts';
import { useLanguage } from '../../i18n/language.tsx';

/** The last message from here, and what the agent had said before it. */
export interface Sent {
  text: string;
  after: string | undefined;
}

interface Props {
  name: string;
  detail: AgentDetail;
  question: string | undefined;
  sent: Sent | null;
}

/** The talk so far, as in any chat: the task, the answer, and the own words. */
export function TalkLines({ name, detail: { brief, said }, question, sent }: Props) {
  const { t } = useLanguage();
  const mine = sent && (
    <li key="sent" data-mine>
      <span className="unseen">{t('talk.you')}</span>
      {sent.text}
    </li>
  );
  // An answer comes below the question.
  const isAnswered = sent !== null && sent.after !== said;
  return (
    <ul className="talk-lines">
      {brief && (
        <li data-mine className="is-brief">
          <span className="unseen">{t('talk.you')}</span>
          {brief}
        </li>
      )}
      {isAnswered && mine}
      {said && (
        <li>
          <span className="unseen">{name}</span>
          {said}
        </li>
      )}
      {question && question !== said && (
        <li className="is-question">
          <span className="unseen">{name}</span>
          {question}
        </li>
      )}
      {!isAnswered && mine}
    </ul>
  );
}
