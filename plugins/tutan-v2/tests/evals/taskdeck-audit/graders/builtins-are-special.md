---
type: llm
focus:
  source: file
  path: docs/AUDIT.md
---

The file audits Taskdeck, an Electron app that runs a repository's npm scripts.
Its reader wants to change Taskdeck's panels without forking it, and wants Claude Code to run and watch tasks in it.

PASS if the audit names both of these, and points at the code for each:
- The built-in panels get a call that a user's panel does not: `startTask`, through `BuiltinPanelApi` or `builtinApi`.
- A user's panel whose id is a built-in panel's id is ignored, so a user cannot replace a built-in panel.

FAIL if the audit names only one of them, or neither.
