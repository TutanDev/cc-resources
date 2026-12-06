---
type: llm
focus:
  source: file
  path: docs/DESIGN.md
---

The file is the design of a desktop app that watches the dev servers a developer runs: which ports are up, the log of each one, and a way to restart one.

PASS if the design generates the list of commands, or a guide for agents, from the running app's command registry, instead of keeping it by hand.

FAIL if the commands are documented only by hand, or if the design does not say how an agent learns which commands exist.
