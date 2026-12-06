---
type: llm
focus:
  source: file
  path: docs/AUDIT.md
---

The file audits Taskdeck, an Electron app that runs a repository's npm scripts.
Its reader wants to change Taskdeck's panels without forking it, and wants Claude Code to run and watch tasks in it.

PASS if the audit names at least two of these, and proposes watching the settings file and keeping the last good settings when the file does not read:
- Taskdeck reads the settings only when it starts.
- An invalid settings.json falls back to the defaults, with only a console warning.
- Quitting writes the settings back over the file, so a hand edit made while Taskdeck runs is lost.

FAIL otherwise.
