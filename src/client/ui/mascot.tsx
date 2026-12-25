/** The robot of the sign, alive: its helmet drops onto it, it blinks, and it looks around. */
export function Mascot({ size = 72 }: { size?: number }) {
  return (
    <svg className="mascot" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <g className="mascot-head">
        <rect x="4" y="12" width="24" height="17" rx="6" fill="#2f6f61" />
        <rect x="7" y="16" width="18" height="10" rx="4" fill="#0b111c" />
        <g className="mascot-eyes" fill="#ffc21a">
          <rect x="11" y="18" width="3" height="6" rx="1.5" />
          <rect x="18" y="18" width="3" height="6" rx="1.5" />
        </g>
      </g>
      <path className="mascot-helmet" d="M5 13a11 9 0 0 1 22 0z" fill="#ffc21a" />
    </svg>
  );
}
