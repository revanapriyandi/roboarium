import { motion } from 'motion/react';
import { useRef, useState } from 'react';

import type { Account, Agent } from '../../../shared/types.ts';
import { useDetail } from '../../data/use-detail.ts';
import { useNow } from '../../data/use-now.ts';
import { toolName } from '../../i18n/format.ts';
import { useLanguage } from '../../i18n/language.tsx';
import type { Manner } from '../../scene/manner.ts';
import { IconButton } from '../icon-button.tsx';
import { Portrait } from '../portrait.tsx';
import { DetailSections } from './detail-sections.tsx';
import { MessageForm } from './message-form.tsx';
import { NowLine } from './now-line.tsx';
import { PermitBox } from './permit-box.tsx';
import { StepList } from './step-list.tsx';
import { type Sent, TalkLines } from './talk-lines.tsx';
import { useBubble } from './use-bubble.ts';
import { useScreen } from './use-screen.ts';

interface Props {
  agent: Agent;
  accounts: Account[];
  /** With what the visitor in the world talks to it. Null for a camera in the air. */
  manner: Manner | null;
  /** It lies on a screen in the world, to which the camera goes. */
  isOnScreen: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onConnect: () => void;
}

/** So many steps fit into a bubble. The rest is on the phone, and on the laptop. */
const FEW = 3;

function PhoneBar() {
  const now = new Date(useNow());
  return (
    <div className="phone-bar" aria-hidden="true">
      {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      <i />
    </div>
  );
}

/** One agent up close: what it does, what it needs, and the means to steer it. */
export function AgentPanel(props: Props) {
  const { agent, accounts, manner, isOnScreen, onClose, onSelect, onConnect } = props;
  const { t } = useLanguage();
  const { id, name, tool, project, permit, question, limit } = agent;
  const detail = useDetail(id, agent.lastAt);
  const [sent, setSent] = useState<(Sent & { id: string }) | null>(null);
  const panel = useRef<HTMLElement>(null);
  const place = useRef<HTMLDivElement>(null);
  // On the way to the computer, and where there is none, it is a bubble.
  const isBubble = !isOnScreen && (manner === 'lean' || manner === 'computer');
  useBubble(panel, isBubble);
  useScreen(place, isOnScreen, manner === 'phone');
  return (
    <div ref={place} className={isOnScreen ? 'on-screen' : undefined}>
      <motion.aside
        ref={panel}
        className="panel"
        data-manner={isBubble ? 'lean' : (manner ?? undefined)}
        aria-label={name}
        initial={{ opacity: 0, x: isOnScreen ? 0 : 32 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: isOnScreen ? 0 : 32 }}
        transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
        onKeyDown={({ key }) => key === 'Escape' && onClose()}
      >
        {manner === 'phone' && <PhoneBar />}
        <header className="panel-head">
          <Portrait id={id} isLead={!agent.parentId} size={44} />
          <div>
            <h2>{name}</h2>
            <p title={project}>
              {toolName(tool, t)}, {project.split('/').at(-1)}
            </p>
          </div>
          <IconButton icon="close" label={t('panel.close')} onClick={onClose} />
        </header>
        <div className="panel-body">
          <div className="panel-talk">
            <NowLine agent={agent} />
            {isBubble && detail && <StepList steps={detail.steps.slice(-FEW)} />}
            {permit && <PermitBox agentId={id} permit={permit} />}
            {limit && <p className="notice bad">{limit}</p>}
            {detail && (
              <TalkLines
                name={name}
                detail={detail}
                question={question}
                sent={sent?.id === id ? sent : null}
              />
            )}
          </div>
          {!detail && <p role="status">{t('panel.loading')}</p>}
          {detail && !isBubble && <DetailSections detail={detail} />}
        </div>
        <MessageForm
          key={id}
          agent={agent}
          accounts={accounts}
          onSent={(text) => setSent({ id, text, after: detail?.said })}
          onStarted={onSelect}
          onConnect={onConnect}
        />
      </motion.aside>
    </div>
  );
}
