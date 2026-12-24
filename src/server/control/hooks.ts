// Answers the hooks of Claude Code: https://code.claude.com/docs/en/hooks
import type { Desk } from './desk.ts';

type Json = Record<string, any>;

const letter = (messages: string[]): string =>
  [
    'The user sent you this message through Roboarium while you were working.',
    'Treat it like any other message of the user:',
    '',
    ...messages,
  ].join('\n');

/** An empty answer lets the agent go on as if nobody had asked. */
export async function answerHook(desk: Desk, event: Json, now: number): Promise<Json> {
  const sessionId = String(event.session_id ?? '');
  const id = event.agent_id ? String(event.agent_id).replace(/^agent-/, '') : sessionId;
  if (!id) return {};
  switch (event.hook_event_name) {
    case 'PostToolUse':
    case 'PostToolUseFailure': {
      if (desk.mailbox.takeStop(id)) {
        return { continue: false, stopReason: 'Stopped by the user in Roboarium.' };
      }
      const messages = desk.mailbox.collect(id, now);
      if (!messages.length) return {};
      const hookEventName: string = event.hook_event_name;
      return { hookSpecificOutput: { hookEventName, additionalContext: letter(messages) } };
    }
    case 'Stop':
    case 'SubagentStop': {
      desk.mailbox.forgetStop(id);
      const messages = desk.mailbox.collect(id, now);
      return messages.length ? { decision: 'block', reason: letter(messages) } : {};
    }
    case 'PermissionRequest': {
      const tool = String(event.tool_name ?? '');
      const input: Json = event.tool_input ?? {};
      if (!desk.runner.isRunning(sessionId)) {
        desk.permits.notice(id, tool, input, now);
        return {};
      }
      const behavior = await desk.permits.ask(id, tool, input, now);
      if (!behavior) return {};
      const decision =
        behavior === 'allow'
          ? { behavior, updatedInput: input }
          : { behavior, message: 'The user refused this in Roboarium.' };
      return { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } };
    }
    default:
      return {};
  }
}
