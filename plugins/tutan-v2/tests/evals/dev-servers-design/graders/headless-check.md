---
type: llm
focus:
  source: file
  path: docs/DESIGN.md
---

The file is the design of a desktop app that watches the dev servers a developer runs: which ports are up, the log of each one, and a way to restart one.

PASS if the design gives a check that loads or renders a plugin without the app's window, and exits with a nonzero code and the error when the plugin fails.

FAIL if a plugin can be checked only by running the app and looking at it.
