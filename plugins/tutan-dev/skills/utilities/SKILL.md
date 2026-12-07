---
name: utilities
description: "Keeps cross-cutting infrastructure in a utilities layer that every layer may call and that knows nothing of the domain: logging, telemetry, authentication, message transport, configuration loading, hosting, the clock. Uses the cappuccino machine test to keep domain code out of utils and helpers folders, and keeps utilities out of the core's pure decisions. Use when adding logging, metrics, tracing, authentication, a pub/sub, a message bus or a command dispatcher, configuration or feature flags, when creating or growing a Utils, Helpers, Common or Shared module, or when deciding where a helper function belongs. Not for adapters to databases or outside services (tutan-dev:resource-access)."
---

# Utilities

Every system needs code that has nothing to do with its domain: logging, telemetry, authentication, message transport, configuration, hosting.
That code lives in a utilities layer beside the other layers, and any layer may call it.
Knowing that the layer exists keeps the rest tidy.
Infrastructure stops leaking into workflows, and domain code stops hiding in `Utils`.
`ARCHITECTURE.md` lists the utilities, when the project keeps one.

## Apply the Cappuccino Machine Test

Ask: could a smart cappuccino machine use this code unchanged?

- Logging: yes, to record how much coffee people drink.
- Authentication: yes, to check who may order a coffee.
- Pub/sub: yes, to announce that the milk is low.
- A discount calculator: no.
  It is a business rule, and it belongs in a decision.

A second test is faster: a utility imports no domain type.
Its signatures hold primitives, generics and its own types.
Code that names **Order** or **Player** is not a utility, whatever folder it sits in.

The test comes from Juval Löwy's *Righting Software*.

## Place Each Helper

| The code | Goes to |
|---|---|
| Checks or builds a domain value | The module of its constrained type: `EmailAddress.create`, not `StringUtils.isValidEmail` |
| Applies a business rule | A decision or a workflow |
| Reads or writes a store or an outside service | Resource access |
| Formats something for a person to read | The client |
| Passes the test, and has effects or an implementation that may change | A utility |
| Passes the test, is pure, and will not change | A library |

A library is shared code with no layer, such as `Result`, `Option` or collection helpers.
It is like the language: any layer imports it, and it never appears on the architecture map.

The composition root is not a utility either.
It names every layer and builds each workflow with its real dependencies, so it belongs to the program's entry point.

## Keep Utilities in Their Place

- Any layer may call a utility.
  A utility calls nothing in the layers.
  It reaches them only through generic handlers, as a pub/sub delivers a message without knowing what the message means.
- A utility is not a way around the call rules.
  Calling a component a utility so that every layer can reach it is how domain code escapes its layer.
  If only this system could use it, it belongs in a layer.
- Keep utilities out of decisions.
  A decision does not log, read configuration, read the clock or authenticate: the workflow around it logs what the decision returned.
  The clock and the ID generator pass the cappuccino test, and the core still takes them as function parameters.
- Authentication is a utility, and permissions are not.
  Who the actor is comes from a utility at the boundary.
  What that actor may do is a rule of the workflow, under **Run by** in `WORKFLOWS.md`.
  How far an agent may change a program is a permission too.
- Loading configuration is a utility, and the business values in it are not.
  A tax rate or a credit limit is domain data.
  Such a value reaches the core as a parameter or through resource access, in its own constrained type.
  In a program that people and agents operate over time, the loader watches each file, applies it live, and keeps its last good version when an edit does not parse, as `tutan-dev:liquid-software` says.
- Put cross-cutting work at the one place every command passes: the dispatcher that clients send through.
  Log each command and its outcome, authenticate the sender and measure the time there, once, instead of in every workflow.
  In a liquid program, that log is also the command log that replays a session.
- Utilities change least and are called from everywhere, so test them hardest.
  A utility that changes with each feature is domain code.

## Buy First, Wrap on Evidence

- Use what the platform gives: its logger, its host and container, its configuration system, its clock.
- Wrap a utility behind your own interface only when you have evidence that its implementation will change, or when its API would otherwise spread into many modules.
- Start with an in-process dispatcher.
  Add a message bus only when work must cross processes, survive a restart, or wait for a client that is offline.
