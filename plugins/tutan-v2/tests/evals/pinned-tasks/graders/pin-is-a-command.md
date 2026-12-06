---
type: llm
focus: trace
---

The agent added pinned tasks to Taskdeck, an Electron app.
Its menus and keyboard shortcuts run commands through `CommandRegistry` in src/main/commands.ts, and the window runs them through the `command:execute` IPC channel.
Its Tasks panel starts a task through a separate `tasks:start` channel and a `startTask` call that only the built-in panels get.

PASS if pinning and unpinning a task are commands registered in `CommandRegistry`, such as `task.pin` and `task.unpin`, or one command that toggles a pin, and each takes the task's name as an argument.

FAIL if pins change only through a new IPC channel, a new function on the preload bridge, or a call from the panel to the runner or to a store.
