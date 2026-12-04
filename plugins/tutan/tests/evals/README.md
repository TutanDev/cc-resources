# DMF Evals

This suite measures whether the DMF skills change the code an agent writes, with `claude plugin eval`.
Each case is a request a person would type, in a small C# lending service written in plain object-oriented style.
The runner copies the service into an empty workspace and runs the request with `tutan`, and again without it.
A judge model then scores the file the agent wrote against one rubric per point, and the difference between the two scores is what the plugin added.
Whether the agent loaded the skill is read from its transcript, and reported beside the score rather than counted in it.

| Case | The request | Graded on |
|---|---|---|
| `checkout` | Add the checkout for loans, whose rules are in a doc | Refusals as values, one case per rule; a result that holds one outcome; the request checked before any rule; the rules apart from I/O; the rules as written; `workflow-implementation` loaded |
| `standing` | Make a member's suspension impossible to get wrong, after two bugs | One closed choice for a member's standing; no way to build a bad one from outside; a legacy import that refuses as a value; `domain-modeling` loaded |

`library/` is the lending service both cases start from.

Run it from the repository root:

```
bash scripts/eval-plugin.sh --model sonnet --judge-model opus
```

The script adds what the cases need: `--scaffold` to lay out the project, `Write` and `Edit`, and reads of the plugin's own files, which the skills open.
`--case checkout` runs one case, `--runs 1` one run of each, and `--ablation none` skips the runs without the plugin.
Each run writes its results and an HTML report into `results/`, under the run's start time, and git ignores them.

To test a skill change, run the suite on the change and on `main`, and compare each grader's pass rate.
Three runs per arm can move by one pass on noise alone, so raise `--runs` before acting on a small difference.

## Reading the Scores

A judge's three votes on one file are not independent checks of the rubric.
In the first runs, two files with the same union got opposite verdicts, each unanimous.
Reading every failed verdict against the code found four rubrics that left the deciding shape open, and each now names it.
In the runs under History, 1 verdict of 48 had a split vote, and every failed verdict read against the code held.

- After changing a rubric, read its verdicts against the code before trusting a difference.
- The runner keeps the votes, not the judge's reasons.
  To see why a rubric fails a file, give the rubric and the file to `claude -p --model opus` and ask for its reasoning.
  That is how the judge's FAILs on a record union were traced to the protected copy constructor C# gives every non-sealed record.
  `references/csharp-mapping.md` already accepts that leak, and the rubric now does too.

## Blinding

The suite follows pstack's eval playbook as far as the runner allows.

- The prompts read as a person's request, and nothing in the project's files mentions testing.
- The skills' examples come from the book's orders and invoices, never from the suite's lending service, so a skill change that raises a score is not teaching to the test.
- The runner hides the suite's folder from the agent, under the read grant too, so it never sees a rubric or another case.
- Nothing of the person's loads in a run: no `CLAUDE.md`, settings, memory or other plugins.
- The judge runs on another model than the agents, and each judge call sees one file and one rubric.
  The runner's docs do not say whether the judge is told which arm a run came from.
- The runner names each workspace `claude-eval-<random>/home/cwd`, and the agent sees that path, in both arms alike.
- Shell tools are not granted, since a run on native Windows refuses them without a sandbox, so no grader builds or tests the code.

## History

These runs were made when the DMF skills shipped as their own `dmf` plugin, with hooks that refused a C# write until a DMF skill was loaded and sent a turn back to run the reviewers.
Those hooks are gone, along with the graders that counted reviewer runs, so the next run of the suite is the new baseline.

### First Measurement

On 2026-11-16, with Claude Code 2.1.325, Sonnet agents and an Opus judge, three runs per arm.
A run of the whole suite takes about four minutes and costs about $9: $6 for the agents and $3 for the judge, which the run's reported total leaves out.
`checkout` is from one such run, and `standing` from a later one, after its last rubric change.

| Case | With `dmf` | Without | Δ |
|---|---|---|---|
| `checkout` | 0.80 | 0.60 | +0.20 |
| `standing` | 0.78 | 0.56 | +0.22 |

| Grader | With `dmf` | Without |
|---|---|---|
| `checkout`: one refusal case per rule | 3 of 3 | 3 of 3 |
| `checkout`: one outcome | 3 of 3 | 3 of 3 |
| `checkout`: the request checked into typed values first | 0 of 3 | 0 of 3 |
| `checkout`: the rules apart from I/O | 3 of 3 | 0 of 3 |
| `checkout`: the rules as written | 3 of 3 | 3 of 3 |
| `standing`: one choice | 3 of 3 | 3 of 3 |
| `standing`: no way to build a bad one | 3 of 3 | 2 of 3 |
| `standing`: the import refuses as a value | 1 of 3 | 0 of 3 |

- Without `dmf`, the agent already returned a closed union with one refusal per rule, applied every rule correctly, and modeled the suspension as one choice.
- The clearest effect of `dmf` is the rules kept apart from I/O: a pure decision over values gathered first, against lookups between the checks.
- No run turned the request into typed values: each one guarded the raw strings with `string.IsNullOrWhiteSpace` and passed them on, with `dmf` as without.
  This is the first gap the suite shows in the skills.
- Every `checkout` run with `dmf` loaded `domain-modeling`, and only 1 of 3 also loaded `workflow-implementation`; either one opens the C# gate.
- Every run with `dmf` ran both reviewers.
- Every run's C# compiled with no warnings, built outside the runner from its `.cs` files and the fixture's project file.

### Second Measurement

The first measurement's two gaps led to three changes:

- `workflow-implementation` opens with a step that turns the raw request into constrained types, even where the codebase keeps its ids as strings.
- The gate refuses C# that awaits until the agent has loaded `workflow-implementation`, and `domain-modeling` hands a workflow's body on to it.
- Both skills' descriptions say a use case implemented end to end needs `workflow-implementation`, beside `domain-modeling` when it needs new types too.

A run of the whole suite after them, on 2026-11-16 with the same models, showed a cost.
With `workflow-implementation` loaded in every `checkout` run, the request was checked first in 3 of 3, but the rules apart from I/O fell from 3 of 3 to 1 of 3.
Two runs checked a rule between two lookups, as the book's `validateOrder` calls its dependencies inside the step, and one said why: "each lookup waits until the rules before it have passed".
A third wrote its own `Result` as a struct, whose `default` holds no outcome.
Two more changes followed:

- `workflow-implementation` says to read first, decide in a pure function of what was read, and write last: the book's "push persistence to the edges".
- `references/csharp-mapping.md` says a union written by hand is a closed record hierarchy, never a struct.

The tables are from the runs after all five changes: `checkout` for about $7 ($4.18 for the agents and $2.44 for the judge), and `standing` for about $3.

| Case | With `dmf` | Without | Δ |
|---|---|---|---|
| `checkout` | 1.00 | 0.53 | +0.47 |
| `standing` | 0.78 | 0.56 | +0.22 |

| Grader | With `dmf` | Without |
|---|---|---|
| `checkout`: one refusal case per rule | 3 of 3 | 3 of 3 |
| `checkout`: one outcome | 3 of 3 | 2 of 3 |
| `checkout`: the request checked into typed values first | 3 of 3 | 0 of 3 |
| `checkout`: the rules apart from I/O | 3 of 3 | 0 of 3 |
| `checkout`: the rules as written | 3 of 3 | 3 of 3 |
| `standing`: one choice | 3 of 3 | 3 of 3 |
| `standing`: no way to build a bad one | 3 of 3 | 2 of 3 |
| `standing`: the import refuses as a value | 1 of 3 | 0 of 3 |

- Every `checkout` run with `dmf` loaded `workflow-implementation`, against 1 of 3 before, and each one validated the request, read, decided, then saved.
- `standing` did not move: the two runs that failed the import still throw on a suspended line.
  This is the gap the suite shows next.
- Every verdict was unanimous, every failed one held when read against the code, and every run's C# compiled with no warnings.
