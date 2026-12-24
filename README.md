# Roboarium

**See your coding agents at work, and steer them.** Roboarium is a live 3D city on your own computer. Your projects share one office building there, with a floor for each, and every agent is a robot that works at a desk of its own. The screen on the desk shows what it does, and the robot gets up when it needs you or when it is done.

[Bahasa Indonesia](README.id.md)

![A floor with its agents. One waits for an answer.](docs/images/room.jpg)

## Why

Run three agents with a few helpers each, and you lose track. One waits for an answer nobody saw. Two rewrite the same file. A third fails the same test for the sixth time. Roboarium shows that at a glance:

- **Needs you:** the robot walks to the yellow carpet and waves. Allow or refuse a command right there.
- **Conflict:** a red spark runs between agents that change the same file.
- **Loop:** an agent failed the same check three times or more.
- **Silent:** an agent has said nothing for too long.
- **Allowance used up:** let another account of Claude Code take over the session, or start the next task with another one.

A lift, the stairs and the number keys take you to a floor. Its sign turns yellow when somebody there needs you, and red for a conflict, a loop or a used-up allowance, so you see it from the street. Agents who lead others have an office of their own, and a project with many agents gets more floors.

Every changed file is a brick in the tower in the middle of its floor, in the colour of the agent that wrote it.

## Start

You need [Node.js](https://nodejs.org) 22.18 or newer. Then:

```sh
npx roboarium
```

Your agents appear by themselves. To look around with made-up agents first, use `npx roboarium --demo`. To run it from the source instead, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Move around

![The city, with your building in the middle.](docs/images/world.jpg)

You are in the city as a person, and see yourself from behind. `V` changes the view: behind you, through your eyes, or from the air.

| To                                     | Do this                                                    |
| -------------------------------------- | ---------------------------------------------------------- |
| Walk, run, jump                        | `W` `A` `S` `D`, `Shift`, `Space`, or the stick on a phone |
| Look around                            | Hold the right mouse button, or drag with one finger       |
| Zoom                                   | Scroll, or two fingers                                     |
| Talk to a robot, sit down, use a thing | `E`, or click it                                           |
| Go to a floor                          | `0` to `9`, the lift, or choose the project at the top     |
| Go to the next agent that waits        | `J`                                                        |
| Start a task, or a new project         | `N`, `B`                                                   |

`?` shows all keys, and `O` sets speed, field of view and graphics.

**From the air the camera works as in Blender:**

| To                                  | Do this                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| Turn around what you look at        | Middle mouse button, the left one on the ground, or one finger                      |
| Slide                               | `Shift` and the middle button, the hand on the right, or two fingers                |
| Zoom                                | Scroll towards something, or `Ctrl` and the middle button                           |
| Look from the front, right or above | `1`, `3` and `7` on the number pad, or an axis of the gizmo. `9` for the other side |
| Turn step by step                   | `2`, `4`, `6` and `8` on the number pad                                             |
| Back to the robot or the floor      | `.` on the number pad                                                               |

![You in front of your building. The guard asks for your access card.](docs/images/walk.jpg)

**A new project** begins in the meeting room. Say what it should become, and recruit the team: Roboarium recommends who is needed, and writes them into `.claude/agents` of the new folder.

The city has the time of your computer and the real weather of Jakarta, from the open data of [BMKG](https://www.bmkg.go.id), so everybody has the same sky. Every kind of weather that BMKG names has its own clouds, from a clear day to a thunderstorm. `ROBOARIUM_WEATHER=off` leaves that out.

A slow computer gets simpler shadows and fewer extras, and in the end an even 30 pictures per second. The picture stays sharp.

## Options

| Option        | What it does                                 |
| ------------- | -------------------------------------------- |
| `--demo`      | A room with made-up agents                   |
| `--port 4117` | Use another port                             |
| `--no-open`   | Only print the link, do not open the browser |

## Watch from elsewhere

A small server in between brings your computer and your phone together.

**On a server with accounts, sign in first.** Open its page, continue with GitHub or Google, and give your building a name. The page then shows one command for the computer where your agents work. A computer that nobody signed in for is turned away.

**On a server of your own without accounts,** run this instead. It prints a link and a QR code:

```sh
npx roboarium connect --relay https://your-relay.example
```

- A new device knocks first. Both screens show the same code, and you let it in on the computer.
- What your agents do is encrypted between your computer and that device. The server has no key.
- Who watches cannot steer: no messages, no permissions, no new tasks.
- `--new-link` puts everybody out. The same link works on one computer at a time, and the newest one has it.

### Run a server for yourself and others

With Docker, yours is up in a few minutes: [docs/hosting.md](docs/hosting.md). People with an account also meet on the street, where they can wave, shake hands and chat. A public one is open at [roboarium.rnevio.com](https://roboarium.rnevio.com).

## What works with which tool

| Tool                                 | Watch          | Start a task | Continue a session | Message while it works       |
| ------------------------------------ | -------------- | ------------ | ------------------ | ---------------------------- |
| Claude Code                          | yes            | yes          | yes                | yes, with steering turned on |
| Codex                                | yes            | yes          | yes                | no                           |
| GitHub Copilot CLI                   | yes            | no           | no                 | no                           |
| Gemini CLI                           | yes            | no           | no                 | no                           |
| OpenCode                             | yes            | no           | no                 | no                           |
| [Anything else](docs/other-tools.md) | yes, over HTTP | no           | no                 | no                           |

Claude Code and Codex can have **several accounts** on one computer, in the menu under AI accounts. They have nothing to do with an account on a server.

Steering adds hooks to the settings of Claude Code. It is off until you turn it on in the room, makes a backup first, and removes only its own hooks when you turn it off.

## Private by design

- The server listens on `127.0.0.1` only, and every request needs a key that is made on your computer.
- It reads the session files that the tools write anyway. At home it sends nothing about you or your agents. It only asks BMKG for the weather.
- While you share, others see what the page **Your data** in the menu says, and nothing else.
- Keys and passwords in commands are masked where they are recognised. Look before you share a screenshot.

More in [SECURITY.md](SECURITY.md).

## Contribute

A reader for another tool, a new language or a better robot are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and [how it is built](docs/architecture.md).

## Licence

[MIT](LICENSE). Icons by [Lucide](https://lucide.dev) (ISC). The human is from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT).
