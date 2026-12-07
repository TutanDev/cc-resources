[![AgentShield](https://merx.help/badge/A+.svg)](https://merx.help/shield)


# cc-resources

TutanDev's personal Claude Code skills, agents and hooks.
The marketplace lists one plugin, `tutan-v2`.
The first plugin, `tutan`, stays in `plugins/tutan/`, but the marketplace no longer lists it, so it cannot be installed from there.

It is a toolset, not a process.
It ships skills, agents and two hooks, and no workflows.
The hooks hold two rules in every project: no em dash, and `unslop` loaded before any Markdown write.
Apart from those, nothing in it fires on its own except a skill the model picks by its description.
Each project decides when its tools run, in its own `CLAUDE.md`, settings or hooks, and `/tutan-v2:correct` adds a project's own checks.

## Install

```
claude plugin marketplace add TutanDev/cc-resources
claude plugin install tutan-v2@cc-resources
```

This installs it at user scope, for you in every repository.
Inside a session, the same commands start with `/plugin`, and `/reload-plugins` loads a new install without a restart.

Skills and agents are namespaced under the plugin: type `/tutan-v2:<skill>`, or describe what you want and Claude picks the skill.

To get a new version, run `claude plugin marketplace update cc-resources`, then `claude plugin update tutan-v2@cc-resources`, and restart Claude Code.
Installed copies stay on their version until `version` in `plugins/tutan-v2/.claude-plugin/plugin.json` goes up.

If you installed `tutan` before the marketplace dropped it, run `claude plugin uninstall tutan@cc-resources`.
It gets no more updates, and its skills answer the same requests as those of `tutan-v2`.

## tutan-v2

`tutan-v2` holds the next version of the domain and system design skills, and copies of the verification and writing skills of `tutan`.
It has no pipeline: the docs are the only interface between its skills, so each one runs alone.

| Skill | Role |
|---|---|
| `domain-discovery` | Documents a domain with the user in `GLOSSARY.md`, `WORKFLOWS.md`, `QUESTIONS.md` and ADRs, and challenges vague terms as the conversation goes |
| `domain-implementation` | Turns those docs into constrained types, unions, outcome unions and pure workflows in any typed language, and lists where each language's compiler stops checking |
| `system-decomposition` | Splits a system by what will change, with evidence for each volatility, places every component in a layer, keeps the calls flowing down, and records the map in `ARCHITECTURE.md` |
| `client-implementation` | Builds clients that only send commands, read state, listen to events and render every outcome, so each one can be thrown away and rebuilt |
| `resource-access` | Builds the adapters between the core and its resources: atomic business verbs, DTOs and stored versions behind the contract, and resource failures as domain cases |
| `utilities` | Keeps cross-cutting infrastructure in a layer that any code may call, and domain code out of `Utils` and `Helpers` |
| `liquid-software` | Shapes programs that people and agents reshape while they run: the shipped defaults are mods on the public API, and every change of state is a command in one catalog that a CLI and MCP tools reach. Eleven principles, L1 to L11, applied to a design, a new feature or an audit, recorded in `ARCHITECTURE.md` beside the layers, and proven by four tests: agent, clone, break and replay |
| `create-verification-skill` | Writes a project-local `verify-<app>` skill and seeds its feature map, then runs the skill's own steps once, end to end, before handing it over |
| `maintain-verification-skill` | Reads every feature's source in parallel with the `tutan-v2:feature-reader` agent, drives every feature live, and ends clean, changed or blocked |
| `unslop` | Cuts AI tells from prose a person reads and gives it a voice |
| `technical-writing` | A layered standard for documentation, pull request descriptions and commit messages |
| `correct` | Finds the corrections you keep repeating in a project, and fixes each class you pick at the highest level that works: architecture, types, a check whose error names the fix, a test, and docs last |

The verification skills, the `feature-reader` agent and the files in `plugins/tutan-v2/references/` started as copies of those in `tutan`, and [Verification](#verification) describes them.
The `tutan-v2` copies also drive a program through its own CLI when it ships one, and read `WORKFLOWS.md` and `ARCHITECTURE.md` for the features to map.
`unslop` and `technical-writing` are copies of those in `tutan`, and [Writing](#writing) describes them.
They differ only in naming each other as `tutan-v2:unslop` and `tutan-v2:technical-writing`.
`correct` and its transcript reader started as copies of those in `tutan`, and [Writing](#writing) describes them.
The `tutan-v2` copy differs in four ways:

- It names `tutan-v2:domain-implementation` for types.
- It names checks for any language: a compiler analyzer or a lint rule, and a dependency test for a call that `ARCHITECTURE.md` does not allow, where `tutan` names a Roslyn analyzer and a Löwy fitness test.
- It skips the two mistakes that the [hooks](#hooks) already refuse.
- It keeps every hook it adds in the project's own `.claude/settings.json` and `.claude/hooks/`.
  A mistake that agents repeat in every project goes in its reply, as a proposed hook for `tutan-v2`.

### Hooks

`tutan-v2` holds two rules at the tool call in every project where it is installed.
A refused call goes back to the agent with a reason that says what to change.
If a hook fails while it checks a call, it refuses the call and says so.

| Rule | What the hook refuses |
|---|---|
| No em dash | A Write or Edit that adds an em dash (U+2014) to a file, an em dash in a notebook cell, and a literal em dash in a Bash or PowerShell command |
| `unslop` before Markdown | A Write or Edit of a `.md`, `.mdx` or `.markdown` file until the agent making it has loaded `tutan-v2:unslop` |

The em dash rule judges a Write or an Edit by what it adds, so a file that already holds em dashes can still be changed.
To search for em dashes from the shell, spell the character by its UTF-8 bytes, `$'\xe2\x80\x94'` in bash, or by its code, `[char]0x2014` in PowerShell.

For `unslop`, a section of the system prompt tells the main conversation to load `tutan-v2:unslop` before the first prose a person reads.
The same section asks for `tutan-v2:technical-writing` too, for documentation, pull request descriptions and commit messages.
A new subagent's task ends with the same note.
Each agent loads the skill for itself: with the Skill tool, as a typed `/tutan-v2:unslop`, or by reading its file.
A fork carries what its parent loaded, and `/clear` unloads it.

A rule that belongs to one project, such as where changelog entries go, is a hook in that project's own settings, and `correct` adds it.

The hooks have limits:

- They do not check a file written through an MCP tool, or Markdown written by a shell command such as `echo "..." > notes.md`.
- They check that an agent loaded `unslop`, not that its text follows the skill.
  Commit messages, pull request bodies and replies get the system prompt's note alone.

The hooks use function hooks, an early-access Claude Code API.
Their tests pass on Claude Code 2.1.337, where a live session refused an em dash in a Bash command.

### How the Skills Fit

The skills hand work to each other through files in the project.
Each skill reads the files that the others wrote:

| File | Written by | Read by |
|---|---|---|
| `GLOSSARY.md`, `WORKFLOWS.md`, `QUESTIONS.md`, `docs/adr/` | `domain-discovery` | Every other skill |
| `ARCHITECTURE.md` | `system-decomposition`, and `liquid-software` for its own sections | `domain-implementation`, `client-implementation`, `resource-access`, `utilities`, `liquid-software`, `create-verification-skill` |
| `.claude/skills/verify-<app>/` | `create-verification-skill`, `maintain-verification-skill` | Any task that must prove a change in the running app |

A new system takes the skills in this order, and skips what it does not need:

1. `domain-discovery` writes down the domain: its terms, every command it accepts with the rules and the outcomes, and the open questions.
2. `system-decomposition` splits the system by what will change, and places each component in a layer.
   For a program that people and agents operate over time, `liquid-software` adds the kernel, the mods and the one command catalog to the same map.
3. `domain-implementation` builds the core: the types and the workflows.
   `resource-access`, `utilities` and `client-implementation` build the layers around it.
4. `create-verification-skill` writes a skill that drives the running app and keeps the proof, and `maintain-verification-skill` keeps it true.

Three rules run through every skill, so that each skill applies them alone:

- Every change of state is a command, and the command keeps one name in `WORKFLOWS.md`, the code, the catalog and every client.
- No workflow and no command waits for a person: it ends in an outcome that asks, and the answer arrives as the next command.
- A choice made without the user is recorded in `QUESTIONS.md`, marked `Assumed:`.

### Sources, and the tutan Plugin

The system design skills keep the ideas of Juval Löwy's *Righting Software* that pay in most systems: volatility-based decomposition, the layers, the call rules and the message as the application.
They leave out the service counts, the ratios and the numbered design documents.
`liquid-software` takes its principles from herdr-app's guide for agents and from Devo's rules.

The marketplace lists only `tutan-v2`, so the two plugins no longer answer the same requests in one install.
To try a `tutan` skill, load the folder for one session with `claude --plugin-dir plugins/tutan`.
With `tutan-v2` installed too, the domain, system design, verification and writing skills of both plugins answer the same requests in that session.
[`plugins/tutan-v2/NOTICE`](plugins/tutan-v2/NOTICE) credits the text adapted from Matt Pocock's skills and from pstack.

## The tutan Plugin

The sections from here to [Maintaining](#maintaining) describe `tutan`, which the marketplace no longer lists.
Its files stay in `plugins/tutan/`, and `claude --plugin-dir plugins/tutan` loads it for one session.
The review and audit skills and agents, `fitness-tests` and `generate-diagram` are only in `tutan`.
[Writing](#writing), [Verification](#verification), [What the Skills Need](#what-the-skills-need) and [Layout](#layout) describe `tutan-v2` too, since it holds copies of the writing and verification skills.

## Skills

### Writing

| Skill | Role |
|---|---|
| `unslop` | Cuts AI tells from prose a person reads and gives it a voice: numbered patterns from AI vocabulary and filler to mannered prose and over-compression, and a section on adding soul |
| `technical-writing` | A layered standard for documentation, pull request descriptions and commit messages: Diátaxis modes, Google developer style sentences, Simplified Technical English instructions and Global English syntax |
| `correct` | Finds the corrections you keep repeating in a project, groups them into classes, and fixes each class you pick at the highest level that works: architecture, types, a check whose error names the fix, a test, and docs last |

`unslop`'s rule numbers match those of the list it was ported from, so a removed rule leaves a gap.
Three rules differ from that list:

- Rule 14, against a colon in mid-sentence, is left out.
- Rule 13 allows a plain hyphen with a space on each side where a dash reads best.
- Rule 17 keeps the heading case a set of documents already uses.

`correct` runs only when you type `/tutan:correct`, or `/tutan-v2:correct` in `tutan-v2`.
It reads the project's recent commits, reverts and review comments, and what you said to agents in the project's own transcripts, through `scripts/list-corrections.mjs`.
It never reads another project's transcripts.
It proposes the classes it found, with their evidence and the level it would fix each at, and changes nothing until you pick.
Each check it adds must refuse a real past mistake before it counts as done.

### Verification

| Skill | Role |
|---|---|
| `create-verification-skill` | Interviews the repository, writes a project-local `verify-<app>` skill and seeds its feature map, then runs the skill's own steps once, end to end, before handing it over |
| `maintain-verification-skill` | Reads every feature's source in parallel, drives every feature live, and ends clean, changed or blocked |

The generated skill lives in the project, at `.claude/skills/verify-<app>/`, and needs no plugin to run:

```
.claude/skills/verify-<app>/
├── SKILL.md          Proof status, then Launch, Doctor, Drive, Evidence, Cleanup, Helpers
├── features/
│   ├── README.md     Baseline, driving conventions, proof rules, entry contract, index
│   └── <feature>.md  Sub-features, entry points, the drive recipe, gotchas
└── scripts/          The helpers, growing into one small <app>-drive CLI
```

It counts as proven only once its own steps ran from launch to cleanup and the evidence survived, under `.verify/<run-id>/`.
[`references/verify-skill.md`](plugins/tutan/references/verify-skill.md) is the contract, and [`references/drive-recipes.md`](plugins/tutan/references/drive-recipes.md) holds a recipe per surface: web UIs, .NET desktop apps with their own renderer, Unity, CLIs and TUIs, HTTP services, and libraries.
Claude Code asks you to approve every write under `.claude/`, so run both skills in the foreground.

### Domain Modeling Made Functional

Scott Wlaschin's method in C#: discover the domain, model it with types that make illegal states unrepresentable, implement workflows as Result-based pipelines, and bridge them to serialization and persistence.
Code is C# by default, following [`references/csharp-mapping.md`](plugins/tutan/references/csharp-mapping.md); ask for F# to get the book's notation.

| Skill | Role |
|---|---|
| `dmf` | Entry point: routes to the phase skills, or runs the whole pipeline with checkpoints |
| `domain-discovery` | Phase 1: events, commands, bounded contexts, workflows, glossary |
| `domain-modeling` | Phase 4: constrained types, unions, lifecycle stages, workflow signatures |
| `workflow-implementation` | Phase 6: composable pipelines, Result-based errors, dependency injection |
| `serialization-persistence` | Phase 8: DTOs, domain mapping, persistence, versioning, CQRS |

### Löwy's Method

Juval Löwy's method for larger systems: volatility-based decomposition, layered services, Design Don'ts, call chains and service wiring.
It interleaves with DMF in one 8-phase pipeline: Löwy draws the service boundaries, DMF models what lives inside them.

| Skill | Role |
|---|---|
| `architecture-advisor` | Entry point: interleaves both methods across the 8 phases |
| `lowys-method` | Löwy entry point: routes to the Löwy phase skills |
| `list-volatilities` | Phase 2: core use cases, axes of volatility, candidate services |
| `classify-structure` | Phase 3: layers, naming, Design Don'ts, ratios |
| `validate-use-cases` | Phase 5: call chains for every core use case |
| `wire-services` | Phase 7: direct, queued, pub/sub, or Message Bus |
| `generate-diagram` | Mermaid layer, call chain, and sequence diagrams |
| `system-decomposer` | Composite: the full Löwy pipeline with checkpoints |
| `arch-reviewer` | Composite: interactive review of existing code or a design, with a scorecard |
| `arch-audit` | Composite: the four reviewer agents in parallel per subsystem, every finding checked against the code by a fresh agent, one ranked report |
| `design-check` | Composite: a design directory checked before it is built: call chains, Design Don'ts, a change simulation per volatility axis, the domain model, staleness |
| `fitness-tests` | Generates Unity EditMode tests that fail on new violations of the mechanical Löwy rules |

## Agents

Read-only agents that run in their own context.
The skills delegate to them, or you can ask for one.

| Agent | Role |
|---|---|
| `tutan:dmf-reviewer` | Domain types, illegal states, workflows, error unions, DTOs and versioning |
| `tutan:fp-reviewer` | Function-level functional style (guidelines G01-G12), with Unity hot-path exceptions |
| `tutan:lowy-reviewer` | Service inventory from the code, layers, naming, the 12 Design Don'ts, closed architecture, ratios, smells |
| `tutan:call-chain-validator` | Each use case traced hop by hop through a design or the code, with a verdict per chain |
| `tutan:feature-reader` | Explains one feature from the source, cites where its feature file drifted, and returns one recipe to drive it |

The four reviewers report findings in the shape of [`references/review-findings.md`](plugins/tutan/references/review-findings.md), with `file:line` evidence and a proof level.

## Design Documents

The DMF and Löwy skills write to `cc-docs/` at the project root.
Each phase writes a numbered file to `cc-docs/design/<topic>/`, and later phases read the earlier ones:

```
01-domain-discovery.md       Phase 1: Understand the domain (DMF)
02-volatilities.md           Phase 2: Decompose by volatility (Löwy)
03-layered-architecture.md   Phase 3: Classify into layers (Löwy)
04-domain-model.md           Phase 4: Model types per service (DMF)
05-call-chains.md            Phase 5: Validate with call chains (Löwy)
06-workflow-pipelines.md     Phase 6: Implement workflows (DMF)
07-service-wiring.md         Phase 7: Wire inter-service communication (Löwy)
08-serialization-bridge.md   Phase 8: Bridge to infrastructure (DMF)
```

Run only the phases you need: a skipped phase leaves a gap, and the entry points flag a file as stale when one of its inputs changed after it.
Reviews go to `cc-docs/reviews/`.
[`references/design-directory.md`](plugins/tutan/references/design-directory.md) defines the directory, and [`references/artifact-pipeline.md`](plugins/tutan/references/artifact-pipeline.md) which file feeds which.

`cc-docs/architecture.md` is the project profile: how the methods map onto that codebase, its approved deviations and its known debt.
Every DMF and Löwy skill and agent reads it first, and [`references/project-profile.md`](plugins/tutan/references/project-profile.md) is its contract.
The fitness tests use the same deviations and debt as their baseline.

## What the Skills Need

| Need | For | Notes |
|---|---|---|
| Node.js 18 or later | `correct` | Runs its transcript reader |
| `git`, and `gh` for a project on GitHub | `correct` | Reads recent commits, reverts and review comments; without `gh` it reads the history alone |
| A C# functional library | The DMF and Löwy skills | Examples use Tutan.Functional (`com.tutan.functional`); name yours in `cc-docs/architecture.md` and the skills translate to it |
| Unity Test Framework (`com.unity.test-framework`) | `fitness-tests` | The generated tests are EditMode NUnit tests |
| Mono.Cecil (`com.unity.nuget.mono-cecil`) | `fitness-tests` | The skill asks before adding it; 1.11.6 works with Unity 6.3; outside Unity, the `Mono.Cecil` NuGet package |
| A Mermaid renderer | `generate-diagram`, `tutan:call-chain-validator` | Optional: diagrams are Mermaid text, which GitHub renders |
| A way to drive the app | The verification skills | Playwright for a web UI, a pseudo-terminal for a TUI; a .NET app with its own renderer needs a command channel and a swapchain screenshot, and Unity a project copy or a player build; the generated skill names what is missing |
| Claude Code with function hooks | The [hooks](#hooks) of `tutan-v2` | Function hooks are an early-access API; the hooks' tests pass on Claude Code 2.1.337 |

## Layout

```
plugins/tutan/
├── .claude-plugin/plugin.json
├── skills/          One folder per skill, with its own references and templates
├── agents/          Read-only agents
├── references/      What several skills share: the DMF and Löwy contracts and rules, and the verification contract
├── scripts/         The transcript reader correct runs
├── tests/           The transcript reader's tests, the fitness analyzer's tests, and the DMF eval suite
└── NOTICE           The MIT notice for the text adapted from pstack

plugins/tutan-v2/
├── .claude-plugin/plugin.json
├── skills/          One folder per skill, with its own references
├── agents/          The feature-reader agent
├── references/      The verification contract, the drive recipes and the feature map example
├── hooks/           hooks.json and register.ts, which hold the em dash and unslop rules
├── types/           The session state the hooks keep, declared for the type checker
├── scripts/         The transcript reader correct runs
├── tests/           The hooks' tests, the transcript reader's tests, the liquid-software evals and trigger queries
├── tsconfig.json    Type-checks the hooks and their tests against the API types Claude Code writes
└── NOTICE           The MIT notices for the text adapted from Matt Pocock's skills and from pstack
```

At the root, `.claude-plugin/marketplace.json` lists `tutan-v2`, and `scripts/` holds the eval and trigger-rate runners that [Maintaining](#maintaining) names.

## Maintaining

- Run `claude plugin validate .`, `claude plugin validate plugins/tutan` and `claude plugin validate plugins/tutan-v2` before pushing.
- Run `node plugins/tutan/tests/corrections.test.mjs` and `node plugins/tutan-v2/tests/corrections.test.mjs` after changing either plugin's `scripts/`.
- Run `claude plugin test plugins/tutan-v2` after changing `plugins/tutan-v2/hooks/`.
  CI does not run it, because it needs Claude Code.
- To try a hook change live, load the folder for one session with `claude --plugin-dir plugins/tutan-v2`, and saving a file reloads the hooks.
  Claude Code then writes the API types to `plugins/tutan-v2/.claude-plugin/types/`, which git ignores, and `npx -p typescript tsc -p plugins/tutan-v2` type-checks the hooks and their tests.
- `claude plugin validate plugins/tutan-v2` warns about TypeScript errors in `tests/evals/taskdeck/`.
  Once a plugin has hooks, the validator type-checks every `.ts` file in it, and that folder holds the Electron app the evals work on, not hook code.
- Run `dotnet test plugins/tutan/tests/fitness` after changing anything under `plugins/tutan/skills/fitness-tests/templates/`; it needs the .NET 8 SDK or later.
- Run `bash scripts/eval-plugin.sh` after changing a DMF skill, and compare its scores with a run on `main`; [`tests/evals/README.md`](plugins/tutan/tests/evals/README.md) says what it measures and costs.
- Run `bash scripts/eval-plugin.sh tutan-v2 --model opus` after changing `liquid-software`; [`plugins/tutan-v2/tests/evals/README.md`](plugins/tutan-v2/tests/evals/README.md) says what it measures and costs.
- Run `node scripts/trigger-rate.mjs plugins/tutan-v2/tests/triggers/liquid-software.json` after changing `liquid-software`'s description, to see how often it loads.
- The eval and trigger-rate scripts run real sessions on your Claude subscription, and a full run of the `liquid-software` cases costs tens of dollars.
- CI runs both plugins' transcript reader tests and the fitness analyzer's tests on every push, and checks that every file checks out with LF on Windows.
- The verification files, the `unslop`, `technical-writing` and `correct` skills, and the transcript reader are in both plugins: when a change applies to both copies, change both in the same commit.
  The copies differ in the plugin name, and in where `create-verification-skill` looks for the run commands: `cc-docs/architecture.md` in `tutan`, `CLAUDE.md` in `tutan-v2`.
  The `tutan-v2` copies also link to the other `tutan-v2` skills: they drive a program through its own CLI, and read `WORKFLOWS.md` and `ARCHITECTURE.md` for the features to map.
  `unslop` and `technical-writing` differ only in the plugin name of their links to each other, and `correct` in the four ways that [tutan-v2](#tutan-v2) lists.
  The transcript readers differ only in the plugin name in their comments.
- To try a change live, load the plugin's folder for one session with `claude --plugin-dir plugins/tutan` or `claude --plugin-dir plugins/tutan-v2`.

## License

Both plugins are under the [MIT License](LICENSE).
`unslop`, `technical-writing`, `correct` and the verification skills adapt text from [pstack](https://github.com/cursor/plugins/tree/bf0c7cd80a/pstack), by Lauren Tan, under the MIT License too, and [`NOTICE`](plugins/tutan/NOTICE) says which.
The verification and writing skills and `correct` of `tutan-v2` started as copies of those, and [`plugins/tutan-v2/NOTICE`](plugins/tutan-v2/NOTICE) credits pstack for them.
The same file credits [Matt Pocock's skills](https://github.com/mattpocock/skills/tree/f72828b/skills/engineering/domain-modeling), under the MIT License, for text that `domain-discovery` of `tutan-v2` adapts.
