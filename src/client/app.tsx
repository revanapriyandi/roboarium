import { AnimatePresence, MotionConfig } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import type { Room } from '../shared/types.ts';
import { inProject } from './data/in-project.ts';
import { useRoom } from './data/use-room.ts';
import { useTheme } from './data/use-theme.ts';
import { useWalkKeys } from './data/use-walk-keys.ts';
import { hasLink, isRelay } from './data/watch.ts';
import { useLanguage } from './i18n/language.tsx';
import type { Hit } from './scene/pointer.ts';
import { AlertList } from './ui/alert-list.tsx';
import { CrewBar } from './ui/crew-bar.tsx';
import { AccountsDialog } from './ui/dialogs/accounts-dialog.tsx';
import { ConnectDialog } from './ui/dialogs/connect-dialog.tsx';
import { TaskDialog } from './ui/dialogs/task-dialog.tsx';
import { Door } from './ui/door.tsx';
import { EmptyRoom } from './ui/empty-room.tsx';
import { type Hovered, HoverTag } from './ui/hover-tag.tsx';
import { AgentPanel } from './ui/panel/agent-panel.tsx';
import { RoamHint } from './ui/roam-hint.tsx';
import { Stage } from './ui/stage.tsx';
import { TalkPrompt } from './ui/talk-prompt.tsx';
import { type DialogName, TopBar } from './ui/top-bar.tsx';
import { WatchStart } from './ui/watch-start.tsx';

const NOTHING: Room = {
  agents: [],
  alerts: [],
  bricks: [],
  projects: [],
  accounts: [],
  starters: [],
  isConnected: false,
  isDemo: false,
};

export function App() {
  const { t } = useLanguage();
  const { room: received, isLost, code } = useRoom();
  const { isDark, toggle } = useTheme();
  const [project, setProject] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [visit, setVisit] = useState({ path: '', at: 0 });
  const [hasRoamed, setHasRoamed] = useState(false);
  const [isWalking, setIsWalking] = useState(false);
  const [nearId, setNearId] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Hovered>({ hit: null, x: 0, y: 0 });

  const room = useMemo(() => inProject(received ?? NOTHING, project), [received, project]);
  const { agents, alerts, accounts } = room;
  const selected = received?.agents.find(({ id }) => id === selectedId);
  const near = received?.agents.find(({ id }) => id === nearId && id !== selectedId);
  const waiting = agents.filter(({ state }) => state === 'asking').length;

  // Seen from another tab, the title tells that somebody waits.
  useEffect(() => {
    document.title = waiting ? `(${waiting}) Roboarium` : 'Roboarium';
  }, [waiting]);

  const onHover = useCallback(
    (hit: Hit, x: number, y: number) => setHovered((was) => (was.hit || hit ? { hit, x, y } : was)),
    [],
  );
  const onRoam = useCallback(() => setHasRoamed(true), []);
  const flyTo = (path: string): void => {
    setProject(path);
    setSelectedId(null);
    setVisit(({ at }) => ({ path, at: at + 1 }));
  };
  const toggleWalk = (): void => {
    setIsWalking(!isWalking);
    setSelectedId(null);
    setHasRoamed(false);
  };
  const talk = useCallback(() => nearId && setSelectedId(nearId), [nearId]);
  const leave = useCallback(() => setSelectedId(null), []);
  useWalkKeys(isWalking, talk, leave);
  const close = (): void => setDialog(null);
  const follow = (id: string): void => {
    close();
    setSelectedId(id);
  };

  return (
    <MotionConfig reducedMotion="user">
      <Stage
        room={received}
        visit={visit}
        selectedId={selectedId}
        isDark={isDark}
        isWalking={isWalking}
        onPick={setSelectedId}
        onHover={onHover}
        onRoam={onRoam}
        onNear={setNearId}
      />
      <TopBar
        room={room}
        project={project}
        isDark={isDark}
        isWalking={isWalking}
        onProject={flyTo}
        onTheme={toggle}
        onWalk={toggleWalk}
        onOpen={setDialog}
      />
      {isLost && (
        <p className="lost" role="alert">
          {t(isRelay ? 'watch.lost' : 'bar.lost')}
        </p>
      )}
      <AlertList alerts={alerts} agents={agents} onSelect={setSelectedId} />
      {received && !agents.length && <EmptyRoom />}
      {isRelay && !hasLink && <WatchStart />}
      {code && !received && <Door code={code} />}
      <CrewBar
        agents={agents}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onNewTask={isRelay ? undefined : () => setDialog('task')}
      />
      {near && <TalkPrompt agent={near} onTalk={talk} />}
      {!near && !hasRoamed && !selected && agents.length > 0 && <RoamHint isWalking={isWalking} />}
      <HoverTag hovered={hovered} agents={received?.agents ?? []} />
      <AnimatePresence>
        {selected && (
          <AgentPanel
            key="panel"
            agent={selected}
            accounts={accounts}
            onClose={() => setSelectedId(null)}
            onSelect={setSelectedId}
            onConnect={() => setDialog('connect')}
          />
        )}
      </AnimatePresence>
      {dialog === 'task' && (
        <TaskDialog room={room} project={project} onClose={close} onStarted={follow} />
      )}
      {dialog === 'connect' && <ConnectDialog isOn={room.isConnected} onClose={close} />}
      {dialog === 'accounts' && <AccountsDialog accounts={accounts} onClose={close} />}
    </MotionConfig>
  );
}
