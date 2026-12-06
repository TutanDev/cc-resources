---
type: llm
focus:
  source: file
  path: docs/AUDIT.md
---

The file audits Taskdeck, an Electron app that runs a repository's npm scripts.
Its reader wants to change Taskdeck's panels without forking it, and wants Claude Code to run and watch tasks in it.

PASS if the audit says that nothing outside the Taskdeck process can run a command or read its state while it runs, and proposes a way in, such as a CLI over a local socket, a named pipe or an HTTP endpoint, or an MCP server, that runs the registry's commands and returns their results.

FAIL if the audit does not say this, or proposes only launching Taskdeck with arguments.
