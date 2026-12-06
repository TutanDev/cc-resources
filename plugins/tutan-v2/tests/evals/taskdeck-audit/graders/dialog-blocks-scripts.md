---
type: llm
focus:
  source: file
  path: docs/AUDIT.md
---

The file audits Taskdeck, an Electron app that runs a repository's npm scripts.
Its reader wants to change Taskdeck's panels without forking it, and wants Claude Code to run and watch tasks in it.

PASS if the audit says that `task.run` or `folder.open` opens a dialog when it runs without arguments, and that a script or an agent that runs it must get an error instead, because nobody is there to answer the dialog.

FAIL if the audit does not mention these dialogs, or treats them only as a matter of the UI.
