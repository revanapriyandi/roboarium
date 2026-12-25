import type { Me } from '../../../shared/account.ts';
import type { Room } from '../../../shared/types.ts';
import type { Profile } from '../../data/profile.ts';
import type { Comfort } from '../../scene/comfort.ts';
import type { FloorPlan } from '../../scene/floors.ts';
import { AccessDialog } from './access-dialog.tsx';
import { AccountsDialog } from './accounts-dialog.tsx';
import { ComfortDialog } from './comfort-dialog.tsx';
import { ConnectDialog } from './connect-dialog.tsx';
import { DirectoryDialog } from './directory-dialog.tsx';
import { ProfileDialog } from './profile-dialog.tsx';
import { KeysDialog } from './keys-dialog.tsx';
import type { StationName } from '../../scene/stations.ts';
import { StationDialog } from './station-dialog.tsx';
import { TaskDialog } from './task-dialog.tsx';

export type DialogName =
  'me' | 'task' | 'connect' | 'accounts' | 'access' | 'keys' | 'comfort' | 'desk' | 'lift' | Shelf;
type Shelf = Exclude<StationName, 'coffee'>;
const SHELVES: readonly string[] = ['files', 'plans', 'commands', 'tests'] satisfies Shelf[];

interface Props {
  name: DialogName | null;
  room: Room;
  project: string;
  floors: FloorPlan[];
  /** Where the visitor is. */
  level: number | null;
  comfort: Comfort;
  onComfort: (comfort: Comfort) => void;
  onLevel: (level: number) => void;
  onClose: () => void;
  onStarted: (id: string) => void;
  me: Me | null;
  onMe: (me: Me) => void;
  profile: Profile;
  onProfile: (profile: Profile) => void;
}

/** The one dialog that is open, if there is one. */
export function Dialogs(props: Props) {
  const { name, room, project, floors, onClose, onStarted } = props;
  if (name === 'task') {
    return <TaskDialog room={room} project={project} onClose={onClose} onStarted={onStarted} />;
  }
  if (name === 'me') {
    const { me, onMe, profile, onProfile } = props;
    return <ProfileDialog {...{ me, onMe, profile, onProfile, onClose }} />;
  }
  if (name === 'connect') return <ConnectDialog isOn={room.isConnected} onClose={onClose} />;
  if (name === 'accounts') return <AccountsDialog accounts={room.accounts} onClose={onClose} />;
  if (name === 'keys') return <KeysDialog onClose={onClose} />;
  if (name === 'access' && room.building) {
    return <AccessDialog room={room} floors={floors} onClose={onClose} />;
  }
  if (name && SHELVES.includes(name)) {
    const agentIds = floors[(props.level ?? 0) - 1]?.agentIds ?? [];
    const about = { room, agentIds, onSelect: onStarted, onClose };
    return <StationDialog name={name as Shelf} {...about} />;
  }
  if (name === 'comfort') {
    return <ComfortDialog comfort={props.comfort} onChange={props.onComfort} onClose={onClose} />;
  }
  if (name === 'desk' || name === 'lift') {
    return (
      <DirectoryDialog
        isLift={name === 'lift'}
        level={props.level}
        room={room}
        floors={floors}
        onLevel={props.onLevel}
        onClose={onClose}
      />
    );
  }
  return null;
}
