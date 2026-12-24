# Contributing

Thank you for helping. Small pull requests with one purpose are the easiest to review.

```sh
npm install
npm run demo    # made-up agents, reloads the page while you edit
npm run dev     # your real agents
npm run check   # formatting, lint, types and tests: the same as in CI
```

## Where things belong

| Folder       | Contents                                                       |
| ------------ | -------------------------------------------------------------- |
| `src/server` | Finds agents, reads what they do, and steers them              |
| `src/client` | The page: the 3D room in `scene`, everything around it in `ui` |
| `src/shared` | The types that both sides use                                  |
| `hooks`      | The script that Claude Code runs after every step              |

[docs/architecture.md](docs/architecture.md) explains how they work together.

## Common contributions

- **Another tool:** write a reader in `src/server/sources` and add it to `index.ts` there. `copilot.ts` is a short example.
- **Several accounts for another tool:** add its folder and commands to `src/server/accounts/keepers.ts`.
- **Another language:** copy `src/client/i18n/en.ts`, translate it together with `roles.ts` and `notice.ts`, and name it in `language.tsx`. A test checks that all placeholders are there.
- **A bug in a reader:** add the line of the transcript that was misread as a test. Remove private content first.

## Rules of the code

- One file, one job. The linter stops at 250 lines.
- Code, comments and commits are in English. Commits follow [Conventional Commits](https://www.conventionalcommits.org).
- No new runtime dependency without a discussion first. The published package has none.
- Whoever changes what is stored, sent or shown to others changes `src/client/i18n/notice.ts` in the same pull request.
- Text in the interface goes through `i18n`, never straight into a component.
