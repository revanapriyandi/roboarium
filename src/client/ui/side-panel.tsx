import { AnimatePresence } from 'motion/react';

import type { Agent, Room } from '../../shared/types.ts';
import type { Manner } from '../scene/manner.ts';
import type { Meeting } from '../scene/meeting.ts';
import { AgentPanel } from './panel/agent-panel.tsx';
import { RecruitPanel } from './recruit/recruit-panel.tsx';

interface Props {
  room: Room;
  agent: Agent | undefined;
  manner: Manner | null;
  isOnScreen: boolean;
  /** A new project comes before everybody who works already. */
  meeting: Meeting | null;
  onMeeting: (meeting: Meeting | null) => void;
  onSelect: (id: string | null) => void;
  onConnect: () => void;
}

/** What covers one side of the world: an agent, or the plan of a new project. */
export function SidePanel(props: Props) {
  const { room, agent, manner, isOnScreen, meeting, onMeeting, onSelect, onConnect } = props;
  return (
    <AnimatePresence>
      {meeting && (
        <RecruitPanel
          key="recruit"
          room={room}
          onMeeting={onMeeting}
          onClose={() => onMeeting(null)}
          onStarted={(id) => {
            onMeeting(null);
            onSelect(id);
          }}
        />
      )}
      {agent && !meeting && (
        <AgentPanel
          key="panel"
          agent={agent}
          accounts={room.accounts}
          manner={manner}
          isOnScreen={isOnScreen}
          onClose={() => onSelect(null)}
          onSelect={onSelect}
          onConnect={onConnect}
        />
      )}
    </AnimatePresence>
  );
}
