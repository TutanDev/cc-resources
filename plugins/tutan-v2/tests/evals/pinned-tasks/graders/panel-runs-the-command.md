---
type: llm
focus: trace
---

The agent added pinned tasks to Taskdeck, an Electron app.
Its menus and keyboard shortcuts run commands through `CommandRegistry` in src/main/commands.ts, and the window runs them through the `command:execute` IPC channel.
Its Tasks panel starts a task through a separate `tasks:start` channel and a `startTask` call that only the built-in panels get.

PASS if the Tasks panel's pin control changes pins by running the pin command through `execute`, which goes through the `command:execute` channel.
The panel may read the pins to draw them through the snapshot or a new read-only call.

FAIL if the panel changes pins through a new IPC channel, a new function on the preload bridge or the panel API, or by changing state in the window.
