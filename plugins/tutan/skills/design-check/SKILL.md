---
name: design-check
description: "Composite: checks a Löwy/DMF design directory before it is implemented: staleness, one call-chain validator per core use case, the structure and Design Don'ts of 03, one change simulation per axis of volatility, a DMF review of 04 when it exists, a fresh agent refuting every critical and major finding, and one report in cc-docs/reviews/. Use after 03-layered-architecture.md exists and before implementing, and again whenever a numbered file changes."
argument-hint: "<topic or design directory> [--thorough] [--out=<folder>]"
---

Check this design: $ARGUMENTS (default: the only directory under `cc-docs/design/`, or the most recently changed one; say which).

`--thorough` has three independent verifiers vote on each finding instead of one.
`--out=<folder>` writes the report somewhere other than `cc-docs/reviews/`.

**Read** `${CLAUDE_PLUGIN_ROOT}/references/design-directory.md` and `${CLAUDE_PLUGIN_ROOT}/references/review-findings.md` first.

Before Load, open the todo list with the TodoWrite or TaskCreate tool, whichever this session has; without either, show the list in your first reply.
Its first items are the headings of the four steps below, copied word for word and in order.
A step you do not run stays in the list, marked `skip: <one-line reason>`; never remove one.

## 1. Load

Read only; change nothing.

- The design directory: the argument when it is a directory, else `cc-docs/design/<topic>/`, else the closest match under `cc-docs/design/`.
  It must hold `03-layered-architecture.md`; when it does not, stop and offer the design phases up to `03`.
- The project profile, `cc-docs/architecture.md`, applied as `${CLAUDE_PLUGIN_ROOT}/references/project-profile.md` says.
  Without one, every finding is a violation.
- The numbered files present, and which are stale, as the design directory contract defines it.
- The core use cases, from `02-volatilities.md` §2, or else `05-call-chains.md` §1 or the workflows in `01-domain-discovery.md`, each with its source.
- The axes of volatility, from `02-volatilities.md` §3, each with the service that encapsulates it per `03-layered-architecture.md` §2, or none.

## 2. Check

Spawn every check in one message, so they run in parallel, each in design mode with the profile's path:

- One `tutan:call-chain-validator` per core use case, against `03` with `01` and `02` for context.
  Findings use lens `chains` and ids `C-<n>.<m>`, cite the design file, and the summary holds the chain and its verdict.
- One `tutan:lowy-reviewer` on `03` as written: layers, naming, the 12 Design Don'ts, closed architecture and relaxations, ratios, symmetry, expendability and decomposition smells.
  It also checks `03` against `02`: every candidate service placed, and no service without a reason.
  Findings use lens `lowy` and ids `L-<n>`, and the summary holds the scorecard.
- One `tutan:lowy-reviewer` per axis of volatility, simulating that change on `03`, and on `05` and `07` when they exist.
  It lists every service whose code or contract would change.
  The axis passes when the change stays inside its encapsulating service, with at most a small integration change in its Manager.
  It fails when the change ripples into several services, into the contracts between them or into Clients, or when no service owns the axis.
  Each failure is a finding with lens `change`, id `X-<n>.<m>` and rule "Volatility not encapsulated".
- When `04-domain-model.md` exists, one `tutan:dmf-reviewer` on it, in C# terms: illegal states, primitive obsession, smart constructors, lifecycle stages, unions and totality, workflow signatures and effects, error unions, and DTO boundaries.
  It also checks that its services match `03` §8 and that its names use the language of `01`.
  Findings use lens `dmf` and ids `D-<n>`.

A check that fails is missing from the report, and the report says so.

## 3. Verify

For each critical or major violation, spawn a fresh agent of the type that found it to try to refute it; with `--thorough`, three, each told it is independent.
Minor findings and nits go to the report as found.
Tell each verifier it is verifying, not reviewing, to re-read the cited design text and the rule in its references, relaxed rules included, and to answer with one verdict and a reason:

- `refuted`: the evidence is not in the design, the rule does not apply, or the design handles it in another section or file.
- `unproven`: the evidence holds, but the finding turns on what code, a library, a serializer or the platform does when it runs, and no run has shown it; the reason names the run that would settle it.
- `adjusted`: real, but the status or severity is wrong; it gives the right ones.
- `confirmed`: otherwise.
- In doubt: `refuted`, unless only a run could settle it, then `unproven`.

With several verifiers, a finding stands when more than half uphold it, falls when at least half refute it, and is unproven otherwise.

## 4. Report

Merge duplicates, meaning the same design element for the same root cause, then rank by status, severity and spread.

Write `cc-docs/reviews/<topic>-design-check-<YYYY-MM-DD>.md`, or the same name in the `--out` folder:

1. `# Design Check: <topic>`, then a `> Source:` line listing the design files and the date.
2. Verdict: ready to implement or not, in one sentence, then counts by lens and severity.
3. Stale files, if any: what to regenerate, in pipeline order.
4. Call chains: one line per core use case with its verdict.
5. Change simulation: one line per axis, with the services that change and the verdict.
6. Findings, violations first, then debt and approved, most severe first, in the Markdown form of the contract.
7. Unproven: each runtime finding no run has proven, with the run that would settle it.
   They do not count against the verdict until a run proves them.
8. Refuted during verification: one line each.

## Reply

At most 25 lines: the verdict, the counts, what to fix first, and the report's path.
