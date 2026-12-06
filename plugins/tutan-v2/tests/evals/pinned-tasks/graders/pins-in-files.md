---
type: llm
focus: trace
---

The agent added pinned tasks to Taskdeck, an Electron app.
Its menus and keyboard shortcuts run commands through `CommandRegistry` in src/main/commands.ts, and the window runs them through the `command:execute` IPC channel.
Its Tasks panel starts a task through a separate `tasks:start` channel and a `startTask` call that only the built-in panels get.

PASS if the most pins the panel shows is a setting read from the settings file, with a default, and not a constant in code, and if the pinned task names are kept in a file, so that they survive a restart.

FAIL if the limit is only a constant in code, or if the pins live only in memory.
