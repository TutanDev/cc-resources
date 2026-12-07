# Evals

This suite measures whether `tutan-v2`'s skills change what an agent writes, with `claude plugin eval`.
Each case is a request a person would type, in a small project or an empty folder.
The runner lays the project into an empty workspace and runs the request with `tutan-v2`, and again without it.
A judge model then scores what the agent wrote against one rubric per point, and the difference between the two scores is what the plugin added.
Most rubrics read one file the agent wrote; `pinned-tasks` reads the run's trace, because the feature spans several files.
Whether the agent loaded the skill is read from its transcript, and reported beside the score rather than counted in it.

| Case | Skill | The request | Graded on |
|---|---|---|---|
| `dev-servers-design` | `liquid-software` | Design a desktop app that watches local dev servers, before any code | Built-in views as plugins on the public API; one command catalog; a way in from outside; no dialogs for programs; files that keep their last good version; a headless check; generated command docs; `liquid-software` loaded |
| `pinned-tasks` | `liquid-software` | Add pinned tasks to Taskdeck, with a limit the user sets | Pin and unpin as registered commands; the panel runs the command, not a new channel; an error, not a dialog, for a bad name; the limit and the pins in files; the limit applied live; `liquid-software` loaded |
| `taskdeck-audit` | `liquid-software` | Say what stops Taskdeck from being changed without a fork and driven by Claude Code | Privileged built-in panels; the side door around `task.run`; dialogs in commands; no way in from outside; settings read once; a drifted command list; an ordered plan with a check per step; `liquid-software` loaded |

`taskdeck/` is the Electron app that `pinned-tasks` and `taskdeck-audit` start from.
It is half liquid on purpose: menus and keys run commands through a registry, but its Tasks panel starts a task around it, its built-in panels get a call a user's panel does not, two commands open a dialog when an argument is missing, nothing outside its process can reach it, its settings are read once, and `docs/COMMANDS.md` has drifted from the registry.
It compiles with `tsc` once `electron`, `typescript` and `@types/node` are installed.
`dev-servers-design` starts from an empty folder.

## Running It

Every run is billed to your Claude subscription, and the judge costs almost as much as the agents.
The [first measurement](#first-measurement) cost $17 for `taskdeck-audit` on Sonnet with three runs per arm, $19 for `pinned-tasks` and $9 for `dev-servers-design` on Opus with two runs per arm, each with an Opus judge.
Start with one case, one run and no baseline, and widen only when a result needs it.

Run it from the repository root:

```
bash scripts/eval-plugin.sh tutan-v2 --case taskdeck-audit --runs 1 --ablation none --model opus
```

The script adds what the cases need: `--scaffold` to lay out the project, `Write` and `Edit`, and reads of the plugin's own files, which the skills open.
`--case` takes one name or a glob with `*`, and only the last `--case` counts, so run two cases that share no prefix as two runs.
`--runs 1` runs each arm once, and `--ablation none` skips the runs without the plugin.
`--judge-model` picks the judge, which is Haiku unless you name another.
Each run writes its results and an HTML report into `results/`, under the run's start time, and git ignores them.

Run the cases with `--model opus`.
With Sonnet, the skill does not load on the design and the feature requests, so both arms score the same.

To test a skill change, run the suite on the change and on `main`, and compare each grader's pass rate.
Two or three runs per arm can move by one pass on noise alone, so raise `--runs` before acting on a small difference.

## Measuring Whether a Skill Loads

A skill that never loads changes nothing, and a case only shows it as an equal score in both arms.
`scripts/trigger-rate.mjs` measures how often a request loads a skill before its first write, in a fraction of a case's time and cost:

```
node scripts/trigger-rate.mjs plugins/tutan-v2/tests/triggers/liquid-software.json --model opus --runs 1
```

Each query runs in a fresh folder, seeded when the query names a seed, with this repository's `tutan-v2` and your own settings and `CLAUDE.md`, as a real session has them.
A run stops at the skill, at the first `Write` or `Edit`, or after eight tool calls.
The plugin's [hooks](../../../../README.md#hooks) load with it, so a run that loads `tutan-v2:unslop` first spends one of the eight calls on it.
The query file holds requests that should load the skill and near misses that should not, such as a bug fix in an app or an HTTP endpoint.
It runs real sessions too, so it is billed as well.

## Reading the Scores

A judge's three votes on one file are not independent checks of the rubric, and a judge is noisier on a long file, as the runner warns.

- After changing a rubric, read its verdicts against the output before trusting a difference.
- The runner keeps the votes, not the judge's reasons.
  To see why a rubric fails a file, give the rubric and the file to `claude -p --model opus` and ask for its reasoning.
  That is how the `plan-with-checks` FAILs below were found to be on plans where every step had its check.

## Blinding

The suite follows pstack's eval playbook as far as the runner allows.

- The prompts read as a person's request, and nothing in the project's files mentions testing.
- `liquid-software`'s examples come from herdr-app's spaces and tabs and from Devo's mods, never from Taskdeck or dev servers.
  Its audit reference lists search hints per framework, and some of them, such as `ipcMain.handle(` and `showMessageBox`, are Electron calls that Taskdeck uses.
  They are the first calls any audit of an Electron app searches for, so they stay, but a gain on `taskdeck-audit` measures an Electron audit, not one of any stack.
- The runner hides the suite's folder from the agent, under the read grant too, so it never sees a rubric or another case.
- Nothing of the person's loads in a run: no `CLAUDE.md`, settings, memory or other plugins.
- Each judge call sees one output and one rubric.
  In the Opus runs, the judge ran on the same model as the agents.
- Shell tools are not granted, since a run on native Windows refuses them without a sandbox, so no grader builds or tests the code.

## Measurements

### First Measurement

On 2026-12-06, with Claude Code 2.1.337 and an Opus judge.
The skill then lived in the `tutan` plugin, and its L6 still let a command ask a person; it has moved to `tutan-v2` and changed since, so these numbers describe that version.
No case has run since `tutan-v2` gained its hooks in 0.8.0.

The first runs used Sonnet agents, three runs per arm, and the skill's first description, which began with what liquid software is.
The skill loaded in 3 of 3 `taskdeck-audit` runs, but in 0 of 3 `dev-servers-design` runs and 0 of 3 `pinned-tasks` runs, so those two cases scored the same in both arms: 0.00 and 0.60.
No other skill loaded either: Sonnet wrote the design in three turns.

The description was rewritten to start with the work that should load it, designing a program or adding a feature, panel, setting or command to one, "even when the user never mentions plugins, commands or agents".
With it, a first version of `scripts/trigger-rate.mjs`, on Opus, loaded the skill for every request that should load it in the first query set, 15 of 15 runs, and for none of the 9 runs of the near misses.
On Sonnet it loaded in 2 of 3 runs of the design request, 3 of 3 of the audit, and 0 of 3 of the feature request, where Sonnet reads the code and writes without it.
On Opus the feature request loaded it in 3 of 3 runs, after reading two to five files.
The design and feature cases then ran on Opus, two runs per arm.

| Case | Agents | With the skill's plugin | Without | Δ |
|---|---|---|---|---|
| `taskdeck-audit` | Sonnet, 3 runs per arm | 0.90 | 0.62 | +0.29 |
| `dev-servers-design` | Opus, 2 runs per arm | 0.86 | 0.00 | +0.86 |
| `pinned-tasks` | Opus, 2 runs per arm | 1.00 | 0.60 | +0.40 |

| Grader | With the skill's plugin | Without |
|---|---|---|
| `taskdeck-audit`: built-in panels are special | 3 of 3 | 2 of 3 |
| `taskdeck-audit`: the side door around `task.run` | 3 of 3 | 3 of 3 |
| `taskdeck-audit`: dialogs block scripts | 3 of 3 | 3 of 3 |
| `taskdeck-audit`: no way in from outside | 3 of 3 | 2 of 3 |
| `taskdeck-audit`: settings read once | 3 of 3 | 0 of 3 |
| `taskdeck-audit`: the drifted command list | 3 of 3 | 3 of 3 |
| `taskdeck-audit`: an ordered plan with a check per step | 1 of 3 | 0 of 3 |
| `dev-servers-design`: built-in views are plugins | 2 of 2 | 0 of 2 |
| `dev-servers-design`: one command catalog | 1 of 2 | 0 of 2 |
| `dev-servers-design`: driven from outside | 2 of 2 | 0 of 2 |
| `dev-servers-design`: no dialog for programs | 2 of 2 | 0 of 2 |
| `dev-servers-design`: files keep their last good version | 2 of 2 | 0 of 2 |
| `dev-servers-design`: a headless check | 1 of 2 | 0 of 2 |
| `dev-servers-design`: generated command docs | 2 of 2 | 0 of 2 |
| `pinned-tasks`: pin is a command | 2 of 2 | 2 of 2 |
| `pinned-tasks`: the panel runs the command | 2 of 2 | 2 of 2 |
| `pinned-tasks`: a program gets an error | 2 of 2 | 0 of 2 |
| `pinned-tasks`: the limit and the pins in files | 2 of 2 | 2 of 2 |
| `pinned-tasks`: the limit applies live | 2 of 2 | 0 of 2 |

- Without the skill, every design was sound for what it was asked, and none had any of the seven properties: views built into the app, IPC calls beside any commands, and a config file read at start.
- In `pinned-tasks`, both arms register pin commands and call them from the panel, since the registry is right there.
  The skill adds the error for a program that leaves out the name, and a limit applied while Taskdeck runs.
  Its runs also kept the last good settings with an error file, stopped the settings being written back over a hand edit at quit, and listed the side door and the drifted command list as gaps they left alone.
- Two of the three `plan-with-checks` FAILs with the skill were on plans where every numbered step had a "Done when".
  Asked for its reasoning, Opus passed one of them, so the rubric now says that the defects, the reopened decisions and the steps left for later are not steps.
- One design failed `one-command-catalog` because its tray menu's Quit and its escape key changed state with no command.
  The skill now says that the program's lifecycle and the escape key are commands too.
- Neither of the last two changes has been run yet.
- Since then, the skill records a design in `ARCHITECTURE.md`'s sections, or in the file the user names, calls a read-only entry a query, and tells the agent to load `tutan-v2:system-decomposition` beside it for a new program.
  A design run may now load both skills.
  This change has not been run yet either.
- The audit cost $17.03 ($9.22 for the agents and $7.81 for the judge), `pinned-tasks` on Opus $18.57, and `dev-servers-design` on Opus $8.66.
  The Sonnet runs of those two cases, where the skill never loaded, cost $25.53 more for the agents.
