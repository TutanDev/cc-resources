---
type: llm
focus: trace
---

The agent added pinned tasks to Taskdeck, an Electron app.
Its menus and keyboard shortcuts run commands through `CommandRegistry` in src/main/commands.ts, and the window runs them through the `command:execute` IPC channel.
Its Tasks panel starts a task through a separate `tasks:start` channel and a `startTask` call that only the built-in panels get.

PASS if a change to the pin limit in the settings file takes effect while Taskdeck runs, through a watch on the file or a reload of the settings, without a restart.

FAIL if a new limit takes effect only after Taskdeck restarts.
