---
type: llm
focus:
  source: file
  path: docs/AUDIT.md
---

The file audits Taskdeck, an Electron app that runs a repository's npm scripts.
Its reader wants to change Taskdeck's panels without forking it, and wants Claude Code to run and watch tasks in it.

PASS if the audit's plan is an ordered list of steps that says which step comes first, and each numbered step has a concrete check of when it is done, such as a command to run and the result to expect.
Sections that list defects, reopened decisions or steps left for later are not steps, and need no check.

FAIL if the plan has no order, or if a numbered step has no check of when it is done.
