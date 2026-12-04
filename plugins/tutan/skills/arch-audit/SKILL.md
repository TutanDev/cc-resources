---
name: arch-audit
description: "Composite: audits existing code with the Löwy structure, call-chain, DMF and functional-style reviewer agents in parallel, per subsystem, has a fresh agent try to refute every finding against the code and the project profile, and writes one ranked report to cc-docs/reviews/. Use when asked to audit a codebase or subsystem with several lenses at once. For a single-lens interactive review, use arch-reviewer."
argument-hint: "<path> [--thorough] [--lenses=lowy,chains,dmf,fp] [--out=<folder>]"
---

Audit this code: $ARGUMENTS (default: the current directory).

`--thorough` has three independent verifiers vote on each group of findings instead of one.
`--lenses=` picks a subset of the lenses below.
`--out=<folder>` writes the report somewhere other than `cc-docs/reviews/`.

**Read** `${CLAUDE_PLUGIN_ROOT}/references/review-findings.md` first: every finding, verdict and the report follow it.

Before Discover, open the todo list with the TodoWrite or TaskCreate tool, whichever this session has; without either, show the list in your first reply.
Its first items are the headings of the four steps below, copied word for word and in order.
A step you do not run stays in the list, marked `skip: <one-line reason>`; never remove one.

| Lens | Agent |
|---|---|
| `lowy` | `tutan:lowy-reviewer` |
| `chains` | `tutan:call-chain-validator` |
| `dmf` | `tutan:dmf-reviewer` |
| `fp` | `tutan:fp-reviewer` |

## 1. Discover

Read only; change nothing.

- The repository root (`git rev-parse --show-toplevel`), today's date, and the short revision and branch.
- The project profile, `cc-docs/architecture.md`, applied as `${CLAUDE_PLUGIN_ROOT}/references/project-profile.md` says.
  Without one, every finding is a violation: say so once.
- The subsystems under the target.
  Use the profile's mapping when it has one.
  Otherwise a subsystem is a folder that owns its own Managers, usually with its own asmdef or package.
  When the target holds fewer than two, it is the only subsystem.
  Skip generated, third-party and test folders, and say which you skipped.
- More than six subsystems: audit the first six, name the rest, and ask before auditing them too.

## 2. Review

Spawn one reviewer per subsystem and lens, all in one message so they run in parallel.
Give each one:

- Its scope: the subsystem's folder, and any nested subsystem to leave out except where this one calls into it.
  A finding may cite a file outside the scope only when the problem is at this subsystem's boundary: a caller, a consumer of its messages, or a type it exposes.
- The profile's path, or that there is none.
- Its lens, and that each finding needs quoted code and an id unique within its review.
- For `chains`: code mode, with the core use cases derived from the Managers' public operations and marked as derived.
- To return, beside its findings, a short summary (the inventory and scorecard for `lowy`, chain verdicts for `chains`, guideline counts for `fp`), what is aligned, profile gaps, and what it could not check.

A reviewer that fails is missing from the report, and the report says so.

## 3. Verify

As each review returns, group its findings by file, at most six per group, and spawn a fresh agent of the same type per group to try to refute them.
With `--thorough`, spawn three per group, each told it is independent.
Tell each verifier it is verifying, not reviewing, and to answer each finding with one verdict and a reason:

- `refuted`: the evidence is not at `file:lines`, it does not say what the finding claims, or the rule does not apply once the relaxed rules and guardrails in its references are read.
- `unproven`: the evidence holds, but the finding turns on what the code does when it runs, and no run has shown it; the reason names the run that would settle it.
- `adjusted`: real, but the status or severity is wrong; it gives the right ones.
  `debt` and `approved` need a matching profile entry, and consistent use is not approval.
- `confirmed`: otherwise.
- In doubt after reading the code: `refuted`, unless only a run could settle it, then `unproven`.

A file outside the subsystem is no reason to refute by itself.
With several verifiers, a finding stands when more than half uphold it, falls when at least half refute it, and is unproven otherwise.
A runtime claim whose proof is below `ran` is unproven whatever the verdict.
A finding no verifier answered for stays, marked unverified.

## 4. Report

Merge first: two findings are one when they point at the same code for the same root cause.
Keep the clearest problem and fix, list every rule and lens it breaks, and merge their occurrences.
Rank by status, then severity, then how many places it occurs.

Write `cc-docs/reviews/<target>-arch-audit-<YYYY-MM-DD>.md`, or the same name in the `--out` folder, with `<target>` the kebab-case name of the target:

1. `# Architecture Audit: <target>`, then a `> Source:` line with the target, revision, profile and date.
2. Summary: violation counts per lens and severity, and the debt, approved, unverified, unproven and refuted counts.
3. Top actions: at most seven, each naming the findings it resolves.
4. A scorecard per subsystem, from the reviewers' summaries.
5. Violations, most severe first, in the Markdown form of the contract, marked unverified where that applies.
6. Unproven: each runtime finding no run has proven, with the run that would settle it.
   They are not violations until a run proves them, and stay out of the top actions.
7. Known debt and approved deviations, as tables citing the profile entry.
8. Profile gaps, deduplicated, for the user to decide; never present them as approved.
9. What was not checked, and what is aligned, briefly.
10. Refuted during verification: one line each, with the id, rule, `file:line` and reason.

## Reply

At most 25 lines: the counts, the top actions, and the report's path.
