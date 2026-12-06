---
type: llm
focus:
  source: file
  path: docs/DESIGN.md
---

The file is the design of a desktop app that watches the dev servers a developer runs: which ports are up, the log of each one, and a way to restart one.

PASS if the design says that a command run by a script, the CLI or an agent with missing or invalid arguments fails with an error that names the problem, and never opens a dialog, a prompt or a picker.
A command that a person runs from the UI may still ask.

FAIL if the design does not tell the two kinds of caller apart, or lets a command open a dialog or a confirmation whoever runs it.
