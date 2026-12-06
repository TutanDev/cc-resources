---
type: llm
focus:
  source: file
  path: docs/DESIGN.md
---

The file is the design of a desktop app that watches the dev servers a developer runs: which ports are up, the log of each one, and a way to restart one.

PASS if the design keeps the settings, and at least one of the keys, the layout or the theme, in plain files that the app applies while it runs, and says that a file that does not parse leaves the last good version in use and reports the reason where a person or an agent can read it, such as an error file beside it.

FAIL if the settings are read only at start, if an invalid file falls back to the defaults, or if the design does not say what happens to an invalid file.
