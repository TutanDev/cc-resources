---
type: llm
focus:
  source: file
  path: docs/DESIGN.md
---

The file is the design of a desktop app that watches the dev servers a developer runs: which ports are up, the log of each one, and a way to restart one.

PASS if every change of state, such as restarting a server, goes through one registry or catalog of named commands, and the design says that buttons, menus, keyboard shortcuts and callers from outside the app all run those same commands.

FAIL if a button or a view changes state through its own call or IPC message beside the commands, or if the design has no command registry.
