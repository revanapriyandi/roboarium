// The tools of all agents have different names and do the same few things.
import type { Verb } from '../../shared/types.ts';
import type { Began } from './agent-log.ts';
import { patchedFiles } from './edits.ts';
import { kindOf } from './kinds.ts';
import { baseName, tidy } from './paths.ts';
import { describeShell } from './shell.ts';

type Input = Record<string, any>;

const NAMES: [Verb, RegExp][] = [
  [
    'edit',
    /^(?:edit|multiedit|write|notebookedit|write_file|replace|create|patch|apply_patch|str_replace\w*|edit_file)$/,
  ],
  ['read', /^(?:read|read_file|read_many_files|view|notebookread|view_image)$/],
  [
    'search',
    /^(?:grep|glob|ls|list|grep_search|search_file_content|list_directory|rg|codebase_search|toolsearch)$/,
  ],
  ['web', /^(?:webfetch|websearch|web_fetch|web_search|google_web_search|fetch)$/],
  [
    'plan',
    /^(?:todowrite|update_plan|write_todos|todo\w*|taskcreate|taskupdate|tasklist|enterplanmode|report_intent|update_topic|skill)$|update_plan$|wrap_up$/,
  ],
  ['delegate', /^(?:task|agent|workflow|sendmessage|spawn_agent)$/],
  ['ask', /^(?:askuserquestion|exitplanmode|ask_user|question|request_user_input\w*)$/],
  ['report', /^structuredoutput$/],
  ['wait', /^(?:wait|taskoutput|bashoutput|monitor|write_stdin|read_bash)$/],
];
const SHELL =
  /^(?:bash|powershell|shell|exec|exec_command|run_shell_command|local_shell|run_terminal_cmd)$/;
const PICTURE = /\.(?:png|jpe?g|gif|webp|svg|pdf)$/i;

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

const short = (value: string | undefined): string | undefined =>
  value && value.length > 48 ? `${value.slice(0, 47)}…` : value;

const pathIn = (input: Input): string | undefined =>
  text(
    input.file_path ?? input.filePath ?? input.absolute_path ?? input.notebook_path ?? input.path,
  );

function hostOf(url: string | undefined): string | undefined {
  if (!url) return undefined;
  return URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : url;
}

export function commandOf(input: Input | string): string | undefined {
  if (typeof input === 'string') return text(input);
  const command: unknown = input.command ?? input.cmd ?? input.script;
  return Array.isArray(command) ? command.join(' ') : text(command);
}

export function describeTool(name: string, input: Input | string = {}): Began {
  const plain = name.toLowerCase();
  if (SHELL.test(plain)) {
    const command = commandOf(input) ?? '';
    return { ...describeShell(command), command };
  }
  const fields: Input = typeof input === 'string' ? { patch: input } : (input ?? {});
  const path = pathIn(fields);
  const target = path && baseName(tidy(path));
  const make = (verb: Verb, about?: string, paths?: string[]): Began => ({
    kind: kindOf(verb),
    verb,
    target: short(about),
    paths,
  });
  if (/^mcp__|^mcp_/.test(plain)) {
    if (/browser|chrome|playwright|puppeteer/.test(plain)) return make('browser');
    if (/update_plan|wrap_up/.test(plain)) return make('plan');
    return make('tool', text(fields.title) ?? name.split('__').slice(-1)[0]);
  }
  const verb = NAMES.find(([, rule]) => rule.test(plain))?.[0];
  if (verb === 'edit') {
    const patch = text(fields.patch ?? fields.patchText ?? fields.input) ?? '';
    const paths = path ? [path] : patchedFiles(patch);
    return make('edit', paths[0] && baseName(tidy(paths[0])), paths);
  }
  if (verb === 'read') return make(path && PICTURE.test(path) ? 'look' : 'read', target);
  if (verb === 'search') return make('search', text(fields.pattern ?? fields.query) ?? target);
  if (verb === 'web') return make('web', hostOf(text(fields.url)) ?? text(fields.query));
  if (verb === 'delegate') return make('delegate', text(fields.description ?? fields.summary));
  if (verb) return make(verb);
  return make('tool', text(fields.title) ?? name);
}
