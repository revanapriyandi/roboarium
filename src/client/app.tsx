import { MotionConfig } from 'motion/react';
import { useCallback, useMemo, useState } from 'react';

import { inProject, nextAsking, NOTHING } from './data/in-project.ts';
import { useForecast } from './data/use-forecast.ts';
import { useMoves } from './data/use-moves.ts';
import { useDevice } from './data/use-device.ts';
import { useMe } from './data/use-me.ts';
import { useMeeting } from './data/use-meeting.ts';
import { useNote } from './data/use-note.ts';
import { useRoom } from './data/use-room.ts';
import { useShortcuts } from './data/use-shortcuts.ts';
import { useTheme } from './data/use-theme.ts';
import { useTitle } from './data/use-title.ts';
import { useShown } from './data/use-shown.ts';
import { useVisitor } from './data/use-visitor.ts';
import { isRelay } from './data/watch.ts';
import { useLanguage } from './i18n/language.tsx';
import type { Manner } from './scene/manner.ts';
import type { GuardOf, Hit } from './scene/pointer.ts';
import type { Offer } from './scene/options.ts';
import { Arrival } from './ui/arrival/arrival.tsx';
import { AlertList } from './ui/alert-list.tsx';
import { CrewBar } from './ui/crew-bar.tsx';
import { type DialogName, Dialogs } from './ui/dialogs/dialogs.tsx';
import { EmptyRoom } from './ui/empty-room.tsx';
import { Gizmo } from './ui/gizmo.tsx';
import { type Hovered, HoverTag } from './ui/hover-tag.tsx';
import { LiftPanel } from './ui/lift-panel.tsx';
import { Notices } from './ui/notices.tsx';
import { OnFoot } from './ui/on-foot.tsx';
import { LevelTitle } from './ui/level-title.tsx';
import { SidePanel } from './ui/side-panel.tsx';
import { Stage } from './ui/stage.tsx';
import { TopBar } from './ui/top-bar.tsx';

export function App() {
  const { t } = useLanguage();
  const { room: received, isLost, code, city } = useRoom();
  const { isDark, toggle } = useTheme();
  const [project, setProject] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [visit, setVisit] = useState({ level: 1, at: 0 });
  const [hasRoamed, setHasRoamed] = useState(false);
  const { view, changeView, comfort, onComfort } = useVisitor();
  const [lift, setLift] = useState(0);
  const [ridesAt, setRidesAt] = useState(0);
  const [level, setLevel] = useState<number | null>(null);
  const [note, tell] = useNote();
  const { isTouch } = useDevice();
  const { moves, steer, take, jump, show } = useMoves();
  const [emotesAt, setEmotesAt] = useState(0);
  const [offer, setOffer] = useState<Offer>(null);
  const [manner, setManner] = useState<Manner | null>(null);
  const [nearId, setNearId] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Hovered>({ hit: null, x: 0, y: 0 });

  const { meeting, setMeeting, gatheredAt, gather } = useMeeting();
  const { me, setMe, room: all } = useMe(received ?? NOTHING);
  const forecast = useForecast(all);
  const room = useMemo(() => inProject(all, project), [all, project]);
  const { agents, alerts } = room;
  const isStranger = code !== null && !received;
  const isReady = received !== null || isStranger;
  const { plan, shown } = useShown({ room: all, isReady, city, isStranger, meeting });
  /** Whoever stands in front of a locked door sees it from the air. */
  const seen = isReady && !isStranger ? view : 'air';
  const isWalking = seen !== 'air';
  const selected = received?.agents.find(({ id }) => id === selectedId);
  const near = received?.agents.find(({ id }) => id === nearId && id !== selectedId);

  useTitle(agents.filter(({ state }) => state === 'asking').length);

  const onHover = useCallback(
    (hit: Hit, x: number, y: number) => setHovered((was) => (was.hit || hit ? { hit, x, y } : was)),
    [],
  );
  const onRoam = useCallback(() => setHasRoamed(true), []);
  const onGuard = useCallback(
    (guard: GuardOf) => (guard === 'home' ? setDialog('access') : tell('guard.locked')),
    [tell],
  );
  const onBlocked = useCallback(() => tell('guard.first'), [tell]);
  /** Nobody sees how the visitor gets from one place to another. */
  const blink = useCallback((then: () => void) => {
    setRidesAt(Date.now());
    setTimeout(then, 230);
  }, []);
  const goTo = (floor: number): void => {
    setSelectedId(null);
    const go = (): void => setVisit(({ at }) => ({ level: floor, at: at + 1 }));
    if (!isWalking) return go();
    // Outside there is no lift, and beside it nobody has to be brought there.
    if (level === null || offer === 'lift') return go();
    blink(go);
  };
  const flyTo = (path: string): void => {
    setProject(path);
    goTo(Math.max(plan.floors.findIndex((floor) => floor.path === path) + 1, 1));
  };
  const use = useCallback(
    (thing: Exclude<Offer, null>) => {
      if (thing === 'meeting') {
        if (!isRelay) blink(gather);
      } else if (thing === 'coffee') tell('station.coffee');
      else if (thing === 'card' || thing === 'sit' || thing === 'greet') take();
      else setDialog(thing);
    },
    [tell, blink, gather, take],
  );
  const planProject = (): void => {
    if (isRelay) return;
    follow(null);
    if (isWalking) blink(gather);
    else gather();
  };
  const act = useCallback(() => {
    if (offer) use(offer);
    else if (nearId) setSelectedId(nearId);
  }, [offer, nearId, use]);
  const close = (): void => setDialog(null);
  const highest = plan.floors.length;
  const climb = (way: number): void => goTo(Math.min(Math.max((level ?? 0) + way, 0), highest));
  useShortcuts({
    Digit: (floor) => floor <= highest && goTo(floor),
    KeyH: () => flyTo(project),
    KeyV: changeView,
    KeyO: () => setDialog('comfort'),
    Escape: () => setSelectedId(null),
    KeyJ: () => setSelectedId((was) => nextAsking(agents, was) ?? was),
    KeyN: () => !isRelay && setDialog('task'),
    KeyB: planProject,
    KeyK: () => setDialog('access'),
    KeyT: toggle,
    '?': () => setDialog('keys'),
    // In the air, the same keys move the camera.
    ...(isWalking && {
      Numpad: (floor) => floor <= highest && goTo(floor),
      KeyE: act,
      Space: jump,
      KeyG: () => setEmotesAt(Date.now()),
      PageUp: () => climb(1),
      PageDown: () => climb(-1),
    }),
  });
  const follow = (id: string | null): void => {
    setDialog(null);
    setSelectedId(id);
  };

  return (
    <MotionConfig reducedMotion="user">
      <Stage
        shown={shown}
        visit={visit}
        lift={lift}
        selectedId={selectedId}
        isDark={isDark}
        view={seen}
        comfort={comfort}
        onPick={setSelectedId}
        onHover={onHover}
        onRoam={onRoam}
        onNear={setNearId}
        onGuard={onGuard}
        onManner={setManner}
        onLevel={setLevel}
        onOffer={setOffer}
        onUse={use}
        onBlocked={onBlocked}
        moves={moves}
        forecast={forecast}
        gatheredAt={gatheredAt}
      />
      <div className="hud">
        {ridesAt > 0 && <div key={ridesAt} className="blink" />}
        <LevelTitle
          level={received ? level : null}
          name={plan.floors[(level ?? 0) - 1]?.name ?? t('lift.lobby')}
        />
        <TopBar
          room={room}
          forecast={forecast}
          project={project}
          isDark={isDark}
          view={view}
          onProject={flyTo}
          onTheme={toggle}
          onView={changeView}
          onOpen={setDialog}
          member={me?.account?.name}
        />
        <Notices isLost={isLost} note={note} />
        {received && plan.floors.length > 0 && !(isTouch && isWalking) && (
          <LiftPanel
            floors={plan.floors}
            agents={received.agents}
            alerts={received.alerts}
            level={level}
            onLevel={goTo}
            onLift={(way) => (isWalking ? way && climb(way) : setLift(way))}
          />
        )}
        {received && !isWalking && <Gizmo />}
        <AlertList alerts={alerts} agents={agents} onSelect={setSelectedId} />
        {received && !agents.length && <EmptyRoom />}
        {isRelay && <Arrival me={me} onMe={setMe} code={isStranger ? code : null} />}
        <CrewBar
          agents={agents}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onNewProject={isRelay ? undefined : planProject}
          onNewTask={isRelay ? undefined : () => setDialog('task')}
        />
        <OnFoot
          isWalking={isWalking}
          offer={meeting ? null : offer}
          near={near?.name}
          isBusy={hasRoamed || Boolean(selected) || !agents.length}
          onAct={act}
          onSteer={steer}
          onJump={jump}
          onEmote={show}
          emotesAt={emotesAt}
        />
        <HoverTag hovered={hovered} agents={received?.agents ?? []} />
        <SidePanel
          room={all}
          agent={selected}
          manner={isWalking ? (manner ?? (nearId === selectedId ? 'lean' : 'phone')) : null}
          meeting={meeting}
          onMeeting={setMeeting}
          onSelect={setSelectedId}
          onConnect={() => setDialog('connect')}
        />
        <Dialogs
          name={dialog}
          room={all}
          project={project}
          floors={plan.floors}
          level={level}
          comfort={comfort}
          onComfort={onComfort}
          onLevel={(floor) => {
            close();
            goTo(floor);
          }}
          onClose={close}
          onStarted={follow}
          me={me}
          onMe={setMe}
        />
      </div>
    </MotionConfig>
  );
}
