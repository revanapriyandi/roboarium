/** What the visitor can do right here. The key does the same as a click. */
export function TalkPrompt({ label, onTalk }: { label: string; onTalk: () => void }) {
  const isTouch = matchMedia('(pointer: coarse)').matches;
  return (
    <button type="button" className="talk-prompt" aria-keyshortcuts="E" onClick={onTalk}>
      {!isTouch && <kbd>E</kbd>}
      {label}
    </button>
  );
}
