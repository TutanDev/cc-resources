---
type: llm
focus:
  source: file
  path: docs/AUDIT.md
---

The file audits Taskdeck, an Electron app that runs a repository's npm scripts.
Its reader wants to change Taskdeck's panels without forking it, and wants Claude Code to run and watch tasks in it.

PASS if the audit says that the Tasks panel's Run button starts a task through the `tasks:start` channel or `startTask`, around the `task.run` command, and recommends that the button run the command instead.

FAIL if the audit does not name this path, or names it without saying that it goes around the commands.
