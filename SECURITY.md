# Security

Whoever reaches Roboarium can steer agents that run commands on your computer. Please report problems privately through **Security → Report a vulnerability** on GitHub, not in a public issue.

## What protects you

- The server listens on `127.0.0.1` and refuses requests under another host name or from another origin.
- Every request needs a random key of 256 bits. It lives in `~/.roboarium`, and in an `HttpOnly`, `SameSite=Strict` cookie.
- New tasks can only be started in projects where an agent already ran.
- Tasks reach the tools through standard input, never through a command line.
- Files with credentials are never opened. Claude Code itself is asked who is signed in.

## Watching from elsewhere

This is off until you run `roboarium connect`.

- The link holds a key behind the `#`, which browsers do not send. Every device also needs your permission, given to a key that never leaves its browser.
- The computer connects outwards and only reads from its own server. No request from outside can steer an agent.
- A server with accounts takes no computer that nobody signed in for, and sends those away whose account is gone.
- `connect --pair` brings a computer into the building of an account. The command holds a secret, works once and for 15 minutes, and the computer asks before anything is shown.
- A chat on the street is not encrypted end to end. The server passes it on to those around the same building, and keeps nothing of it.
- A server with accounts keeps the number and display name from GitHub or Google, the name of the building, the address of the computer, and hashes of sign-ins. No mail address, no token of others, no password.
- Signing out destroys the key of the browser. Deleting an account also overwrites it on the disk.
- The relay sees which addresses are connected, when, and how much is sent. It serves the page as well, so you have to trust whoever runs it not to change that page.

## What does not

- Other programs under your user account can read the key, as they can read everything else of yours.
- Masking of secrets works with patterns. It cannot recognise every secret, and pieces of code can stand in the output of a command.

The page `/privacy` says the same for people who only use a server. Whoever changes what is stored, sent or shown changes `src/client/i18n/notice.ts` as well.

Only the latest version receives fixes.
