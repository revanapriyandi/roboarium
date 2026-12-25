# Changelog

All notable changes are listed here, following [Keep a Changelog](https://keepachangelog.com) and [Semantic Versioning](https://semver.org).

## [0.1.4] - 2026-12-25

### Fixed

- Keys no longer reach the city before the curtain opens. `B` opened a new project there, while you were left standing on the street.

## [0.1.3] - 2026-12-25

### Added

- The camera goes up to the screen: of the phone in the hand, of the laptop on the knees, or of the computer on the desk of an agent. What it does and what you write lies right on that screen.
- An entrance: a curtain that shows how far the city is, a word to whoever has just signed in, and a flight from the sky down to the street, where you are greeted.
- A profile with your name and the colour of your shirt. It stays in the browser.
- Sound, made in the browser without any file: steps, the lift, the guard, rain, birds and crickets, and a call when an agent needs you. `M` turns it off.

### Changed

- Bubbles fit every size of screen, and a long task shows its beginning first.

## [0.1.2] - 2026-12-25

### Added

- Talking to an agent as a person does: with the phone while you stand, with a laptop on your knees while you sit, and next to an agent you walk round its desk, bend down to its screen and see its words in a bubble.
- A page at `/about` that says what Roboarium is and why somebody signs in, without an account.

### Changed

- `npx roboarium connect` remembers the server, and its hints name the command that works without an installation.

### Fixed

- The command from the page works again on a computer that has moved in with it before.
- When the light changes, the city no longer repeats the last command, such as going to a floor.
- Steps of an agent stand below each other again.

## [0.1.1] - 2026-12-25

### Changed

- The package names its author and its home page, and the README starts with `npx roboarium`.

### Fixed

- `roboarium connect` no longer ends with a line about a failed assertion on Windows.

## [0.1.0] - 2026-12-25

### Added

- One building for all your projects: a lobby with a reception, a floor for every project, offices for those who lead, a lift and stairs. The buildings of others stand around it, and are locked.
- You as a person in it: behind yourself, through your eyes or from the air, with walking, running, jumping and sitting, a stick for phones, and settings for speed, view and graphics.
- A camera in the air that works as in Blender: the middle button, `Shift` and `Ctrl`, zooming to the pointer, the number pad, and a gizmo with the axes.
- A guard who asks for the access card, stops those who have none, and gets angry at whoever pushes.
- A meeting room where a new project begins, with a recommended team for it.
- A robot with a desk of its own for every agent of Claude Code, Codex, Copilot CLI, Gemini CLI and OpenCode.
- A bar with everybody at work, team by team: who leads, who helps, what they do, and how far they are.
- Alerts for questions, conflicts, loops, silence and used-up allowances.
- Steering: messages, permissions, stopping, new tasks, and handing a session to another account.
- Several accounts for Claude Code and for Codex, to choose from for every new task.
- Watching from elsewhere over an encrypted relay, for devices that the owner let in, and who can be put out again.
- Servers with accounts: signing in with GitHub or Google, a name for the building, and one command that brings a computer in.
- A Docker image for such a server, and a script that asks for everything signing in needs.
- Meeting others on the street: names, emotes, shaking hands, and a chat with bubbles that also works with a keyboard and a screen reader.
- What happens to data and the terms of use, at `/privacy` and `/terms`, and next to every step where something is shared.
- The time of your own clock, and the weather of Jakarta from BMKG, each kind with its own clouds: from threads of ice on a clear day to the anvil and the lightning of a thunderstorm.
- A steady number of pictures per second on slow devices, without a blurred picture.
- English and Indonesian, light and dark, and a demo.

### Security

- A server with accounts only takes computers whose owner has signed in, and sends them away when the account is deleted.
- Signing out destroys the key to the building in this browser, so an old link in its history leads no further than the door.
- An account that is deleted is also overwritten on the disk of the server.

### Fixed

- One finger no longer turns the camera in the air twice as far.
- A command that fails ends, also when it had started a server.
- `Enter` presses the button that has the focus again, and no longer opens the chat instead.
- Before the first hour of the forecast, the city shows that forecast and not made-up rain.
- Two computers with the same link no longer push each other out for ever. The older one stops.
- Accounts are found on Windows also when Claude Code or Codex was installed with npm.
