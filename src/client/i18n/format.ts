import type { Action, Alert, Tool } from '../../shared/types.ts';
import type { Translate } from './language.tsx';

const TOOLS: Record<Exclude<Tool, 'other'>, string> = {
  claude: 'Claude Code',
  codex: 'Codex',
  copilot: 'Copilot',
  gemini: 'Gemini',
  opencode: 'OpenCode',
};

export const toolName = (tool: Tool, t: Translate): string =>
  tool === 'other' ? t('tool.other') : TOOLS[tool];

/** Short enough to be read in passing: 12s, 4m, 1h 5m. */
export function duration(ms: number): string {
  const seconds = Math.max(Math.round(ms / 1000), 0);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}h${rest ? ` ${rest}m` : ''}`;
}

export const actionText = ({ verb, target }: Action, t: Translate): string =>
  [t(`verb.${verb}`), target].filter(Boolean).join(' ');

export function alertText(alert: Alert, name: string, now: number, t: Translate): string {
  const { type, agentIds, count = agentIds.length, path = '', at } = alert;
  const file = path.split('/').at(-1)!;
  return t(`alert.${type}`, { name, count, path: file, time: duration(now - at) });
}
