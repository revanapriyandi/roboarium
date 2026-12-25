import { Greeting } from './greeting.tsx';
import { Splash } from './splash.tsx';
import type { useWelcome } from './use-welcome.ts';

/** The curtain, and the first words behind it. */
export function Welcome(props: ReturnType<typeof useWelcome>) {
  const { account, agents, profile, onProfile, entrance, isIn } = props;
  return (
    <>
      <Greeting isOn={entrance.isGreeting && isIn} name={profile.name} agents={agents} />
      <Splash {...{ entrance, account, profile, onProfile }} />
    </>
  );
}
