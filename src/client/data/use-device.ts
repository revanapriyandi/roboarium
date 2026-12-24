import { useEffect, useState } from 'react';

const TOUCH = '(pointer: coarse)';
const UPRIGHT = '(orientation: portrait) and (width < 720px)';

function useMedia(query: string): boolean {
  const [isMatch, setIsMatch] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const follow = (): void => setIsMatch(media.matches);
    follow();
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, [query]);
  return isMatch;
}

/** Fingers instead of a mouse, and a phone that is held upright. */
export function useDevice(): { isTouch: boolean; isUpright: boolean } {
  const isTouch = useMedia(TOUCH);
  const isUpright = useMedia(UPRIGHT);
  return { isTouch, isUpright: isTouch && isUpright };
}
