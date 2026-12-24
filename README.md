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

You need [Node.js](https://nodejs.org) 22.18 or newer. The package is not on npm yet, so run it from the source:

```sh
git clone https://github.com/revanapriyandi/roboarium.git
cd roboarium
npm install
npm run build
npm start
```

Your agents appear by themselves. To look around with made-up agents first, use `npm start -- --demo`.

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

![You in front of your building. The guard asks for your access card.](docs/images/walk.jpg)

**A new project** begins in the meeting room. Say what it should become, and recruit the team: Roboarium recommends who is needed, and writes them into `.claude/agents` of the new folder.

The city has the time of your computer and the real weather of Jakarta, from the open data of [BMKG](https://www.bmkg.go.id), so everybody has the same sky. `ROBOARIUM_WEATHER=off` leaves that out.

A slow computer gets simpler shadows and fewer extras, and in the end an even 30 pictures per second. The picture stays sharp.

## Options

| Option        | What it does                                 |
| ------------- | -------------------------------------------- |
| `--demo`      | A room with made-up agents                   |
| `--port 4117` | Use another port                             |
| `--no-open`   | Only print the link, do not open the browser |

## Watch from elsewhere

On the computer with your agents, run `npm start -- connect --relay https://your-relay.example`. It shows a link and a QR code for your phone.

- A new device knocks first. Both screens show the same code, and you let it in on the computer.
- Everything is encrypted between your computer and that device. The relay has no key.
- Who watches cannot steer: no messages, no permissions, no new tasks.
- `--new-link` puts everybody out.

The same link works on one computer at a time. The newest one has it.

### Run a server for yourself and others

```sh
npm start -- relay --port 8080 --behind-proxy
```

Put it behind a server that adds HTTPS. Without more settings nobody has to sign in, and everybody comes with a link. With these, people sign in with GitHub or Google, give their building a name, and meet on the street, where they can wave, shake hands and chat:

| Variable                                         | Meaning                                                                       |
| ------------------------------------------------ | ----------------------------------------------------------------------------- |
| `ROBOARIUM_ORIGIN`                               | The address of the server, such as `https://city.example`                     |
| `ROBOARIUM_GITHUB_ID`, `ROBOARIUM_GITHUB_SECRET` | An OAuth app of GitHub. It comes back to `/auth/github/back`                  |
| `ROBOARIUM_GOOGLE_ID`, `ROBOARIUM_GOOGLE_SECRET` | The same for Google, with `/auth/google/back`                                 |
| `ROBOARIUM_OPERATOR`, `ROBOARIUM_CONTACT`        | Who you are, and a mail address or page for questions about data. Both needed |
| `ROBOARIUM_DATA`                                 | The folder for accounts. `~/.roboarium/relay` when left out                   |

Everybody can read `/privacy` and `/terms` without signing in. They describe what this code does. Read them before you open a server to others, and have them checked where the law asks for more.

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
