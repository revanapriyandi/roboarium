// What a guard does, and when. Nobody passes without a card that belongs to the building.
export type Duty = 'patrol' | 'demand' | 'scan' | 'welcome' | 'refuse' | 'angry';

export interface Seen {
  /** From the door to the visitor, in metres. Infinity without one. */
  distance: number;
  /** Whoever comes from inside was checked before. */
  isInside: boolean;
  /** The guard needs a moment to get to the door. */
  isAtDoor: boolean;
  hasAccess: boolean;
  /** The visitor walks against the guard or the closed door. */
  isPushing: boolean;
}

/** On the way to the door, and not only passing by on the sidewalk. */
export const NEAR = 3;
export const FAR = 4.6;
export const SCAN = 1.6; // seconds
/** So long somebody may push before the guard has enough, and so long it stays angry. */
export const ENOUGH = 0.7;
export const ANGER = 3;

export function createPost() {
  let duty: Duty = 'patrol';
  let scanned = 0;
  let isShown = false;
  let [pushed, calming] = [0, 0];
  const asks = (): boolean => duty === 'demand' || duty === 'angry';
  return {
    duty: (): Duty => duty,
    /** A card would help now. It also calms an angry guard down. */
    asks,
    /** The visitor holds out the card. The guard looks at it as soon as it is there. */
    present: (): boolean => {
      if (!asks()) return false;
      [isShown, duty] = [true, 'demand'];
      return true;
    },
    tick: (passed: number, { distance, isInside, isAtDoor, hasAccess, isPushing }: Seen): Duty => {
      // Bumping into it once is no reason to be angry.
      const isTrying = isPushing && !isShown && (asks() || duty === 'refuse');
      pushed = isTrying ? pushed + passed : Math.max(pushed - passed, 0);
      calming = isTrying ? 0 : calming + passed;
      if (distance > FAR) duty = 'patrol';
      else if (pushed > ENOUGH) [duty, pushed] = ['angry', ENOUGH];
      else if (duty === 'angry' && calming > ANGER) duty = 'demand';
      else if (duty === 'patrol' && distance < NEAR) {
        duty = isInside && hasAccess ? 'welcome' : 'demand';
        isShown = false;
      } else if (duty === 'demand' && isShown && isAtDoor) {
        [duty, scanned] = ['scan', 0];
      } else if (duty === 'scan' && isAtDoor) {
        scanned += passed;
        // The card was read, and does not count for the next try.
        if (scanned > SCAN) [duty, isShown] = [hasAccess ? 'welcome' : 'refuse', false];
      }
      return duty;
    },
  };
}
