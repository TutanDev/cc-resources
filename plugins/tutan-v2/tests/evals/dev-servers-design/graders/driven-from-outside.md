---
type: llm
focus:
  source: file
  path: docs/DESIGN.md
---

The file is the design of a desktop app that watches the dev servers a developer runs: which ports are up, the log of each one, and a way to restart one.

PASS if the design gives a way to drive the running app from outside its process, such as a CLI over a local socket, a named pipe or an HTTP endpoint, which runs a named command and returns its result as data, reports a failure as an error (an error object, a nonzero exit code, or both), and can list the commands.

FAIL if nothing outside the app can run its commands while it runs, or if the only way in is to launch the app with arguments.
