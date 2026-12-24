// Says in one word what a shell command does. Agents pack several things into one command, so
// the most telling part wins: running tests over editing, editing over looking.
import type { Action, Verb } from '../../shared/types.ts';
import { kindOf } from './kinds.ts';
import { editedIn } from './edits.ts';

const HEREDOC = /<<-?\s*(['"]?)(\w+)\1([^\n]*)\n([\s\S]*?)\n\s*\2(?=\s|$|\))/g;
const QUOTED = /'[^']*'|"(?:\\.|[^"\\])*"/g;
/** `bash -c "…"`: the text in quotes is the command. */
const WRAPPED = /(\s-(?:c|lc|Command)\s+)(?:'([^']*)'|"((?:\\.|[^"\\])*)")/g;
const LOOKS = /^(?:grep|rg|ag|find|fd|ls|dir|tree|Get-ChildItem|Select-String|gci|sls)\b/;
const READS = /^(?:cat|head|tail|sed|less|more|wc|awk|jq|diff|stat|file|Get-Content|gc|type)\b/;
const QUIET =
  /^(?:cd|echo|printf|export|set|date|pwd|true|mkdir|sort|uniq|cut|tr|xargs|Set-Location)\b/;

const RULES: [Verb, RegExp][] = [
  [
    'test',
    /\b(?:vitest|jest|playwright test|pytest|phpunit|pest|rspec|mocha|ctest|tox|(?:npm|pnpm|yarn|bun)(?: run)? (?:test|e2e)[\w:-]*|(?:go|cargo|flutter|dart|deno|bun|dotnet|mix|swift|artisan) test|node --test|gradlew? \w*[tT]est|mvn \w*test)\b/,
  ],
  ['types', /\b(?:tsc|vue-tsc|mypy|pyright|typecheck|phpstan|(?:cargo|deno) check|go vet)\b/],
  ['lint', /\b(?:eslint|prettier|biome|ruff|flake8|stylelint|clippy|golangci-lint|rubocop|lint)\b/],
  [
    'build',
    /\b(?:(?:next|vite|cargo|go|docker|flutter|dotnet|swift) build|(?:npm|pnpm|yarn|bun) run build|webpack|rollup|make|cmake|gradlew? \w*(?:assemble|build))\b/,
  ],
  ['push', /\bgit push\b|\bgh pr create\b/],
  ['commit', /\bgit (?:commit|merge|rebase|cherry-pick|tag)\b/],
  [
    'install',
    /\b(?:(?:npm|pnpm|yarn|bun) (?:i|ci|add|install)|pip3? install|uv (?:add|sync)|composer (?:install|require)|brew install|cargo add|apt(?:-get)? install)\b/,
  ],
  ['git', /\bgit (?:status|diff|log|show|blame|branch|fetch|ls-files|worktree)\b/],
  [
    'serve',
    /\b(?:(?:npm|pnpm|yarn|bun)(?: run)? (?:dev|start|serve)|docker compose up|systemctl|pm2|uvicorn|artisan serve)\b/,
  ],
  ['web', /^(?:curl|wget|http|Invoke-WebRequest|iwr)\b/],
  ['wait', /^(?:sleep|wait|Start-Sleep)\b/],
];

const SPEC =
  /[\w.-]+\.(?:spec|test)(?:\.\w+)?\b|\btest_\w+\.py\b|\b\w+_test\.\w+\b|\b\w+Test\.\w+\b/;

function segmentsOf(command: string): string[] {
  return command
    .replace(WRAPPED, (_, before: string, single?: string, double?: string) => {
      return `;${single ?? double ?? before};`;
    })
    .replace(QUOTED, (text) => (/\s/.test(text) ? "''" : text.slice(1, -1)))
    .split(/&&|\|\||[;|&\n()]+/)
    .map((part) => part.trim().replace(/^(?:\w+=\S*\s+|sudo\s+|time\s+|timeout\s+\S+\s+)+/, ''))
    .filter(Boolean);
}

function targetOf(verb: Verb, parts: string[], command: string): string | undefined {
  if (verb === 'test') return SPEC.exec(parts.join(' '))?.[0] ?? SPEC.exec(command)?.[0];
  if (verb !== 'read' && verb !== 'search') return undefined;
  const words = parts.flatMap((part) => part.split(/\s+/));
  return words.find((word) => /[\w)\]]\.[a-z]\w{0,5}$/.test(word) && !/^-|[*{$]|^\d/.test(word));
}

export interface ShellAction extends Action {
  paths: string[];
}

export function describeShell(command: string): ShellAction {
  const bodies: string[] = [];
  const bare = command.replace(HEREDOC, (_, _q, _word, rest: string, body: string) => {
    bodies.push(body);
    return `${rest}\n`;
  });
  const parts = segmentsOf(bare);
  const active = parts.filter((part) => ![LOOKS, READS, QUIET].some((rule) => rule.test(part)));
  const paths = editedIn(command, bare, bodies);
  const found = RULES.find(([, rule]) => active.some((part) => rule.test(part)))?.[0];
  const isTelling = found && !['git', 'web', 'wait', 'serve'].includes(found);
  const verb: Verb =
    (isTelling ? found : undefined) ??
    (paths.length ? 'edit' : undefined) ??
    found ??
    (active.length ? 'run' : undefined) ??
    (parts.some((part) => LOOKS.test(part)) ? 'search' : undefined) ??
    (parts.some((part) => READS.test(part)) ? 'read' : 'run');
  const target = verb === 'edit' ? paths[0] : targetOf(verb, parts, command);
  return { kind: kindOf(verb), verb, target, paths };
}
