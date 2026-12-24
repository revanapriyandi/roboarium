# How Roboarium is built

```mermaid
flowchart LR
  files[Session files of the tools] --> sources --> log[AgentLog] --> room[RoomService]
  room -- server-sent events --> page[Page]
  page -- requests --> desk[Desk] --> mailbox[Mailbox and permits]
  desk --> runner[Runner] --> tools[claude, codex]
  hook[Hook script] <--> mailbox
```

## Server, `src/server`

| Folder     | Job                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `sources`  | One reader per tool. Each turns the files of its tool into an `AgentLog`.                                                      |
| `log`      | `AgentLog` and what it needs: which action a command is, which files it writes, test results, to-do lists, masking of secrets. |
| `room`     | Puts all agents together and finds alerts.                                                                                     |
| `control`  | Messages, permissions, starting and stopping, and the hooks in the settings of Claude Code.                                    |
| `accounts` | The accounts of Claude Code on this computer, and copying a session to another one.                                            |
| `http`     | The server: access control, the API, the live stream, and the files of the page.                                               |
| `demo`     | Writes made-up transcripts, which the usual reader then reads.                                                                 |

The server looks at the files every 400 ms while a page is open, and sends the whole room when something changed.

## Page, `src/client`

| Folder   | Job                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scene`  | The room in three.js, without React. `scene.ts` puts it together, `sites.ts` gives every project a workshop, `view.ts` is the camera, `walk.ts` lets the visitor walk, `world/solids.ts` knows what is in the way, `shell.ts` closes a workshop that is far away, `quality.ts` keeps slow devices smooth, `world` is the land around with its city, traffic and time of day, and `feel.ts` decides where a robot stands and how it looks. |
| `ui`     | React components around the room.                                                                                                                                                                                                                                                                                                                                                                                                         |
| `data`   | The live stream, requests, and small hooks.                                                                                                                                                                                                                                                                                                                                                                                               |
| `i18n`   | Texts and formats.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `styles` | Plain CSS. Colours and sizes are in `tokens.css`.                                                                                                                                                                                                                                                                                                                                                                                         |

Everything in the 3D room can also be reached with the keyboard through the list of agents below it.

## How a message reaches a running agent

1. The page sends the message, and it waits in the mailbox.
2. After its current step, Claude Code runs `hooks/roboarium-hook.mjs`.
3. The script asks the server, and hands the message over as additional context.

Without a running server the script ends at once, so it never holds an agent up.
