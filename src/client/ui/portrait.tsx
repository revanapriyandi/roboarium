import { type Look, lookOf } from '../scene/looks.ts';

const CORNERS: Record<Look['head'], number> = { box: 8, round: 13, screen: 4, egg: 11 };

/** The head of a robot as in the room, so that both are easy to match. */
export function Portrait({
  id,
  isLead,
  size = 34,
}: {
  id: string;
  isLead: boolean;
  size?: number;
}) {
  const { shell, accent, head } = lookOf(id, isLead);
  return (
    <svg className="portrait" width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      {isLead ? (
        <path d="M6 11a11 9 0 0 1 22 0z" fill="#ffc21a" />
      ) : (
        <path d="M17 3v6" stroke={accent} strokeWidth="3" strokeLinecap="round" />
      )}
      <rect x="3" y="9" width="28" height="22" rx={CORNERS[head]} fill={shell} />
      <rect x="7" y="14" width="20" height="12" rx={CORNERS[head] / 2} fill="#0b111c" />
      <circle cx="13" cy="20" r="2.4" fill={accent} />
      <circle cx="21" cy="20" r="2.4" fill={accent} />
    </svg>
  );
}
