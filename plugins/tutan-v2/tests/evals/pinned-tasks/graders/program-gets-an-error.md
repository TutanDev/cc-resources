---
type: llm
focus: trace
---

The agent added pinned tasks to Taskdeck, an Electron app.
Its menus and keyboard shortcuts run commands through `CommandRegistry` in src/main/commands.ts, and the window runs them through the `command:execute` IPC channel.
Its Tasks panel starts a task through a separate `tasks:start` channel and a `startTask` call that only the built-in panels get.

PASS if running the pin command with no task name, or with a name that is not one of the open folder's scripts, fails with an error that names the problem, and opens no dialog and no picker.

FAIL if the pin command opens a dialog or a picker when the name is missing, or if it accepts a missing or unknown name without an error.
