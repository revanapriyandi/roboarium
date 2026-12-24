import type { Emote } from '../../shared/city.ts';
import { crowd } from '../data/crowd.ts';
import { useDevice } from '../data/use-device.ts';
import type { TextKey } from '../i18n/en.ts';
import { useLanguage } from '../i18n/language.tsx';
import type { Offer } from '../scene/options.ts';
import { Chat } from './chat.tsx';
import { EmoteBar } from './emote-bar.tsx';
import { KeysHint } from './keys-hint.tsx';
import { TalkPrompt } from './talk-prompt.tsx';
import { TouchPad } from './touch-pad.tsx';
import { TurnHint } from './turn-hint.tsx';

const OFFERS: Record<Exclude<Offer, null>, TextKey> = {
  card: 'guard.show',
  lift: 'lift.ride',
  greet: 'emote.greet',
  desk: 'desk.ask',
  meeting: 'use.meeting',
  sit: 'seat.sit',
  files: 'use.files',
  plans: 'use.plans',
  commands: 'use.commands',
  tests: 'use.tests',
  coffee: 'use.coffee',
};

interface Props {
  isWalking: boolean;
  offer: Offer;
  /** The name of the robot next to the visitor. */
  near: string | undefined;
  /** Somebody knows the keys by now, or looks at something else. */
  isBusy: boolean;
  onAct: () => void;
  onSteer: (right: number, ahead: number) => void;
  onJump: () => void;
  onEmote: (name: Emote) => void;
  /** Changes with the key that opens the emotes. */
  emotesAt: number;
}

/** What one can do in the world, and with which keys or thumbs. */
export function OnFoot(props: Props) {
  const { isWalking, offer, near, isBusy, onAct, onSteer, onJump, onEmote, emotesAt } = props;
  const { t } = useLanguage();
  const { isTouch, isUpright } = useDevice();
  const label = offer ? t(OFFERS[offer]) : near && t('walk.talk', { name: near });
  return (
    <>
      {label ? (
        <TalkPrompt label={label} onTalk={onAct} />
      ) : (
        !isBusy && <KeysHint isWalking={isWalking} />
      )}
      {isWalking && crowd && <Chat crowd={crowd} />}
      {isWalking && <EmoteBar openedAt={emotesAt} onShow={onEmote} />}
      {isTouch && isWalking && <TouchPad onSteer={onSteer} onJump={onJump} />}
      {isUpright && isWalking && <TurnHint />}
    </>
  );
}
