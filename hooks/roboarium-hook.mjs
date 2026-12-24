// Claude Code runs this after every step. It asks Roboarium whether there is a message for the
// agent. Without a running Roboarium it ends at once, and never stands in the way of the agent.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const home = process.env.ROBOARIUM_HOME ?? join(homedir(), '.roboarium');

try {
  const link = JSON.parse(readFileSync(join(home, 'link.json'), 'utf8'));
  process.kill(link.pid, 0);
  const event = JSON.parse(readFileSync(0, 'utf8'));
  const { hook_event_name, session_id, agent_id, tool_name, tool_input } = event;
  const isQuestion = hook_event_name === 'PermissionRequest';
  // Results of tools can be large and are nobody's business, so they stay here.
  const about = {
    hook_event_name,
    session_id,
    agent_id,
    ...(isQuestion && { tool_name, tool_input }),
  };
  const answer = await fetch(`http://127.0.0.1:${link.port}/hook`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${link.key}` },
    body: JSON.stringify(about),
    // A question for permission waits for a person. Everything else has to be quick.
    signal: AbortSignal.timeout(isQuestion ? 3_500_000 : 2_000),
  });
  const text = answer.ok ? await answer.text() : '';
  if (text && text !== '{}') process.stdout.write(text);
} catch {
  // Roboarium is closed or slow. The agent goes on.
}
