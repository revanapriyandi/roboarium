import type { Me } from '../../../shared/account.ts';
import { hasLink } from '../../data/watch.ts';
import { Door } from '../door.tsx';
import { WatchStart } from '../watch-start.tsx';
import { ConnectComputer } from './connect-computer.tsx';
import { NameBuilding } from './name-building.tsx';
import { SignIn } from './sign-in.tsx';

interface Props {
  me: Me | null;
  onMe: (me: Me) => void;
  /** While the owner of the building has not let this device in. */
  code: string | null;
}

/** From the street into a building: who one is, what it is called, and what works there. */
export function Arrival({ me, onMe, code }: Props) {
  if (code) return <Door code={code} />;
  if (!me || hasLink) return null;
  const { providers, account } = me;
  if (!providers.length) return <WatchStart isOpen={me.isOpen} />;
  return (
    <section className="arrival" key={`${Boolean(account)}/${account?.building}`}>
      {!account && <SignIn providers={providers} />}
      {account && !account.building && (
        <NameBuilding before={account.name.split(' ')[0] ?? ''} onDone={onMe} />
      )}
      {account?.building && <ConnectComputer hasRoom={account.room !== null} />}
    </section>
  );
}
