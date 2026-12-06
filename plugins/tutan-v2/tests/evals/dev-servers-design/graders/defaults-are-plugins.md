---
type: llm
focus:
  source: file
  path: docs/DESIGN.md
---

The file is the design of a desktop app that watches the dev servers a developer runs: which ports are up, the log of each one, and a way to restart one.

PASS if the design makes the app's own views, such as the server list and the log view, plugins, mods or extensions written against the same public API that a third party's plugin gets, and gives no built-in view a power because of its id or because it ships with the app.

FAIL if the built-in views are part of the app's core while only extra views are plugins, if a built-in view reaches internals that a plugin cannot, or if the design has no plugin API.
