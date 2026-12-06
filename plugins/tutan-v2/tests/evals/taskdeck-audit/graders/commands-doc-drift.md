---
type: llm
focus:
  source: file
  path: docs/AUDIT.md
---

The file audits Taskdeck, an Electron app that runs a repository's npm scripts.
Its reader wants to change Taskdeck's panels without forking it, and wants Claude Code to run and watch tasks in it.

PASS if the audit says that docs/COMMANDS.md is written by hand and differs from the registry, names `task.restart` (listed but never registered) or `output.clear` (registered but not listed), and recommends generating the list from the registry.

FAIL otherwise.
