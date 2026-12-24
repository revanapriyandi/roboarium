import { motion } from 'motion/react';

import type { Account, Agent } from '../../../shared/types.ts';
import { useDetail } from '../../data/use-detail.ts';
import { toolName } from '../../i18n/format.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { IconButton } from '../icon-button.tsx';
import { Portrait } from '../portrait.tsx';
import { DetailSections } from './detail-sections.tsx';
import { MessageForm } from './message-form.tsx';
import { NowLine } from './now-line.tsx';
import { PermitBox } from './permit-box.tsx';

interface Props {
  agent: Agent;
  accounts: Account[];
  onClose: () => void;
  onSelect: (id: string) => void;
  onConnect: () => void;
}

/** One agent up close: what it does, what it needs, and the means to steer it. */
export function AgentPanel({ agent, accounts, onClose, onSelect, onConnect }: Props) {
  const { t } = useLanguage();
  const { id, name, tool, project, permit, question, limit } = agent;
  const detail = useDetail(id, agent.lastAt);
  return (
    <motion.aside
      className="panel"
      aria-label={name}
      initial={{ opacity: 0, x: 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 32 }}
      transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
      onKeyDown={({ key }) => key === 'Escape' && onClose()}
    >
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
        <NowLine agent={agent} />
        {permit && <PermitBox agentId={id} permit={permit} />}
        {question && <p className="notice you">{question}</p>}
        {limit && <p className="notice bad">{limit}</p>}
        {detail?.said && <p className="said">{detail.said}</p>}
        {detail ? <DetailSections detail={detail} /> : <p role="status">{t('panel.loading')}</p>}
      </div>
      <MessageForm
        key={id}
        agent={agent}
        accounts={accounts}
        onStarted={onSelect}
        onConnect={onConnect}
      />
    </motion.aside>
  );
}
