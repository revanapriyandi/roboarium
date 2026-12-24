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
- The relay sees which addresses are connected, when, and how much is sent. It serves the page as well, so you have to trust whoever runs it not to change that page.

## What does not

- Other programs under your user account can read the key, as they can read everything else of yours.
- Masking of secrets in commands works with patterns. It cannot recognise every secret.

Only the latest version receives fixes.
