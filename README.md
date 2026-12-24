# Roboarium

**See your coding agents at work, and steer them.** Roboarium is a live, open 3D world on your own computer. Every project has its own workshop there, and every agent is a robot that works at a desk of its own. The screen on the desk shows what it does, and the robot gets up when it needs you or when it is done.

[Bahasa Indonesia](README.id.md)

![A workshop with its agents. One waits for an answer.](docs/images/room.jpg)

## Why

Run three agents with a few helpers each, and you lose track. One waits for an answer nobody saw. Two rewrite the same file. A third fails the same test for the sixth time. Roboarium shows that at a glance:

- **Needs you:** the robot walks to the yellow carpet and waves. Allow or refuse a command right there.
- **Conflict:** a red spark runs between agents that change the same file.
- **Loop:** an agent failed the same check three times or more.
- **Silent:** an agent has said nothing for too long.
- **Allowance used up:** let another Claude Code account take over the session.

The sign above a workshop turns yellow when somebody in it needs you, so you see it from far away.

From far away, workshops are office buildings in a city, and the more agents, the higher. Light in the windows means that somebody works, and a rain cloud hangs over a workshop with a conflict, a loop or a used-up allowance. A building opens when you come near.

Every changed file is a brick in the tower in the middle of its workshop, in the colour of the agent that wrote it.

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

![The city with the offices of several projects.](docs/images/world.jpg)

| To                                     | Do this                                                |
| -------------------------------------- | ------------------------------------------------------ |
| Look around                            | Drag, or one finger                                    |
| Zoom, from a face up to the whole land | Scroll, or two fingers                                 |
| Move                                   | `W` `A` `S` `D` or the arrow keys, faster with `Shift` |
| Drag the land                          | Right mouse button, or two fingers                     |
| Follow a robot and steer it            | Click it, or choose it in the list                     |
| Fly to a project                       | Choose it at the top, or click its building            |

### Walk around yourself

![You in front of a robot that waits for an answer.](docs/images/walk.jpg)

Press the footprints at the top to enter the world as a person. Walk with `W` `A` `S` `D`, run with `Shift`, or click where you want to go. Next to a robot, press `E` to talk to it, and `Esc` to end the talk.

The world has the time of your computer, from sunrise to night. The button with the sun or the moon switches between day and night.

A slow computer gets simpler shadows and fewer extras, and in the end an even 30 pictures per second. The picture stays sharp.

Up to nine projects have a workshop at the same time. The list always shows everybody.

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

There is no public relay yet. Run your own with `npm start -- relay --port 8080 --behind-proxy`, behind a server that adds HTTPS.

## What works with which tool

| Tool                                 | Watch          | Start a task | Continue a session | Message while it works       |
| ------------------------------------ | -------------- | ------------ | ------------------ | ---------------------------- |
| Claude Code                          | yes            | yes          | yes                | yes, with steering turned on |
| Codex                                | yes            | yes          | yes                | no                           |
| GitHub Copilot CLI                   | yes            | no           | no                 | no                           |
| Gemini CLI                           | yes            | no           | no                 | no                           |
| OpenCode                             | yes            | no           | no                 | no                           |
| [Anything else](docs/other-tools.md) | yes, over HTTP | no           | no                 | no                           |

Steering adds hooks to the settings of Claude Code. It is off until you turn it on in the room, makes a backup first, and removes only its own hooks when you turn it off.

## Private by design

- The server listens on `127.0.0.1` only, and every request needs a key that is made on your computer.
- It reads the session files that the tools write anyway. Roboarium itself sends nothing to anybody.
- Keys and passwords in commands are masked where they are recognised. Look before you share a screenshot.

More in [SECURITY.md](SECURITY.md).

## Contribute

A reader for another tool, a new language or a better robot are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and [how it is built](docs/architecture.md).

## Licence

[MIT](LICENSE). Icons by [Lucide](https://lucide.dev) (ISC). The human is from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT).
