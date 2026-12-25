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

| Folder     | Job                                                                                                                                                |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sources`  | One reader per tool. Each turns the files of its tool into an `AgentLog`.                                                                          |
| `log`      | `AgentLog` and what it needs: which action a command is, which files it writes, test results, to-do lists, masking of secrets.                     |
| `room`     | Puts all agents together and finds alerts.                                                                                                         |
| `control`  | Messages, permissions, starting and stopping, and the hooks in the settings of Claude Code.                                                        |
| `accounts` | The accounts of AI tools on this computer. `keepers.ts` knows the folder and the commands of every tool. Also copies a session to another account. |
| `projects` | Makes the folder of a new project, and writes its team into it.                                                                                    |
| `weather`  | Asks BMKG for the weather, and answers with what is known.                                                                                         |
| `share`    | `roboarium connect`: seals what may be seen, and lets devices in.                                                                                  |
| `relay`    | The public server between a computer and those who watch it, and the people on its streets.                                                        |
| `members`  | Signing in to such a server, and who has which building.                                                                                           |
| `http`     | The server: access control, the API, the live stream, and the files of the page.                                                                   |
| `demo`     | Writes made-up transcripts, which the usual reader then reads.                                                                                     |

The server looks at the files every 400 ms while a page is open, and sends the whole room when something changed.

## Page, `src/client`

| Folder   | Job                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scene`  | The city in three.js, without React. `scene.ts` puts it together. `floors.ts` decides who works on which floor, and `building.ts` builds the house. `view.ts` is the camera, `air.ts` and `sides.ts` let it move as in Blender, `walk.ts` and `walker.ts` move the visitor, and `people.ts` shows the others on the street. `manner.ts` decides whether the visitor talks to an agent with the phone, the laptop or face to face, `talk.ts` brings them there, and `closeup.ts` takes the camera to the screen on which they read. `feel.ts` decides where a robot stands and how it looks, `quality.ts` keeps slow devices smooth, and `world` is the land around with its city, traffic, weather and time of day. |
| `ui`     | React components around the room.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `data`   | The live stream, requests, and small hooks. `crowd.ts` and `nav.ts` go past React, for what changes in every picture.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `i18n`   | Texts and formats. `notice.ts` holds what is said about data, and the terms.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `sound`  | Everything that can be heard, made with the Web Audio API. `tunes.ts` holds the notes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `styles` | Plain CSS. Colours and sizes are in `tokens.css`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

Everything in the 3D room can also be reached with the keyboard through the list of agents below it.

## How a message reaches a running agent

1. The page sends the message, and it waits in the mailbox.
2. After its current step, Claude Code runs `hooks/roboarium-hook.mjs`.
3. The script asks the server, and hands the message over as additional context.

Without a running server the script ends at once, so it never holds an agent up.
