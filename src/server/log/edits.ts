// Which files a shell command writes. Transcripts do not say so, so this reads the command.
// ponytail: patterns, not a shell parser. Whoever calls it drops paths that are not on the disk.
const PATH = String.raw`[\w@~.:/\\()\[\]+-]*[\w)\]]\.\w{1,8}`;
const REDIRECT = new RegExp(
  String.raw`(?:cat|echo|printf)\b[^|;&\n]*?>{1,2}\s*["']?(${PATH})`,
  'g',
);
const IN_PLACE = /\b(?:sed|perl)\s+(?:-\w+\s+)*-\w*i\b[^\n;|&]*/g;
const CMDLETS = new RegExp(
  String.raw`\b(?:Set-Content|Add-Content|Out-File|tee)\s+(?:-\w+\s+)*["']?(${PATH})`,
  'g',
);
const PATCHED = /^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm;
const SCRIPT_WRITES = /open\([^)\n]*["'][wa]b?["']|write_text\(|writeFile|WriteAllText/;
const IN_QUOTES = new RegExp(String.raw`["'\`](${PATH})["'\`]`, 'g');
const NOT_A_SOURCE = /\.(?:log|tmp|png|jpe?g|out)$|^\/dev\/|^\/tmp\//;

const all = (text: string, pattern: RegExp): string[] =>
  [...text.matchAll(pattern)].map((match) => match[1]!.trim());

/** Files named in a script that writes. Imports such as "./thing.ts" are not meant. */
const inScript = (body: string): string[] =>
  SCRIPT_WRITES.test(body)
    ? all(body, IN_QUOTES).filter((path) => /[/\\]/.test(path) && !/^(?:\.{1,2}|@)[/\\]/.test(path))
    : [];

export const patchedFiles = (patch: string): string[] => all(patch, PATCHED);

export function editedIn(command: string, bare: string, bodies: string[]): string[] {
  const inPlace = (bare.match(IN_PLACE) ?? []).flatMap((part) =>
    part
      .replace(/'[^']*'|"[^"]*"/g, ' ')
      .split(/\s+/)
      .filter((word) => new RegExp(`^${PATH}$`).test(word)),
  );
  const inline = /\b(?:python3?|node|ruby)\b[^\n]*\s-(?:c|e)\s/.test(bare) ? [bare] : [];
  const paths = [
    ...patchedFiles(command),
    ...all(bare, REDIRECT),
    ...inPlace,
    ...all(bare, CMDLETS),
    ...[...bodies, ...inline].flatMap(inScript),
  ];
  return [...new Set(paths)].filter((path) => !NOT_A_SOURCE.test(path));
}
