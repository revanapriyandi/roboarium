# Show another tool in the room

Any program on this computer can report what it does. Send a report whenever something changes:

```sh
curl http://localhost:4117/api/report \
  -H "Authorization: Bearer $(cat ~/.roboarium/key)" \
  -H "Content-Type: application/json" \
  -d '{"id": "my-agent", "name": "My agent", "cwd": "/home/me/app", "verb": "edit", "target": "cart.ts", "files": ["src/cart.ts"]}'
```

| Field       | Meaning                                                                                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`, `cwd` | Required. The same `id` stays the same robot.                                                                                                                |
| `name`      | Shown in the room.                                                                                                                                           |
| `state`     | `working` (usual), `asking`, `idle`, `done` or `stopped`.                                                                                                    |
| `verb`      | `edit`, `read`, `search`, `web`, `git`, `test`, `types`, `lint`, `browser`, `build`, `install`, `serve`, `commit`, `push`, `run`, `think` (usual) or `plan`. |
| `target`    | What it is about, such as a file name.                                                                                                                       |
| `files`     | Files that this step writes. They count when the next report arrives.                                                                                        |
| `said`      | The last words of the agent.                                                                                                                                 |

An agent leaves the room 30 minutes after its last report.
