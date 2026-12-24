/** A key as it looks on the keyboard, or a mouse with the button that is meant. */
export function Key({ name }: { name: string }) {
  if (!['LMB', 'RMB', 'MMB', 'Wheel'].includes(name)) return <kbd>{name}</kbd>;
  return (
    <kbd title={name}>
      <svg className="icon" width="13" height="18" viewBox="0 0 14 20" role="img" aria-label={name}>
        <rect x="1" y="1" width="12" height="18" rx="6" />
        <path d="M1 8h12M7 1v7" />
        {name === 'LMB' && <path d="M7 1.5v6H1.5V7A5.5 5.5 0 0 1 7 1.5z" fill="currentcolor" />}
        {name === 'RMB' && <path d="M7 1.5v6h5.5V7A5.5 5.5 0 0 0 7 1.5z" fill="currentcolor" />}
        {name === 'Wheel' && <path d="M7 4v3" strokeWidth="4" />}
        {name === 'MMB' && <path d="M7 2.5v4.5" strokeWidth="5" />}
      </svg>
    </kbd>
  );
}
