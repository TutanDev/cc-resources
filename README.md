[![AgentShield](https://merx.help/badge/A+.svg)](https://merx.help/shield)


# cc-resources

TutanDev's personal Claude Code skills, agents and hooks, in two plugins:

| Plugin | What it holds | Where it belongs |
|---|---|---|
| `tutan` | The `unslop`, `technical-writing` and `correct` skills, and two hooks | User scope, so it reaches every project |
| `tutan-dev` | Nine skills for designing, building and verifying software, and the `feature-reader` agent | User scope, or project scope in the repositories that build software with it |

It is a toolset, not a process.
It ships skills, an agent and two hooks, and no workflows.
The hooks hold two rules in every project: no em dash, and `unslop` loaded before any Markdown write.
Apart from those, nothing in it fires on its own except a skill the model picks by its description.
Each project decides when its tools run, in its own `CLAUDE.md`, settings or hooks, and `/tutan:correct` adds a project's own checks.

## Install

```
claude plugin marketplace add TutanDev/cc-resources
claude plugin install tutan@cc-resources
claude plugin install tutan-dev@cc-resources
```

Each install is at user scope, for you in every repository.
To install `tutan-dev` for one repository only, run `claude plugin install tutan-dev@cc-resources --scope project` from that repository, which records it in the repository's `.claude/settings.json`.
Inside a session, the same commands start with `/plugin`, and `/reload-plugins` loads a new install without a restart.

Skills and agents are namespaced under their plugin: type `/tutan:<skill>` or `/tutan-dev:<skill>`, or describe what you want and Claude picks the skill.

To get a new version, run `claude plugin marketplace update cc-resources`, then `claude plugin update <plugin>@cc-resources` for each plugin, and restart Claude Code.
Installed copies stay on their version until `version` in the plugin's `.claude-plugin/plugin.json` goes up.

### Moving from an Earlier Plugin

- If you installed `tutan-v2`, run `claude plugin uninstall tutan-v2@cc-resources`, then install `tutan` and `tutan-dev`.
  The two plugins hold everything `tutan-v2` held.
- If you installed the first `tutan`, run `claude plugin update tutan@cc-resources`.
  The update replaces its skills with the three of the new `tutan`, and you install `tutan-dev` for the rest.

## tutan

| Skill | Role |
|---|---|
| `unslop` | Cuts AI tells from prose a person reads and gives it a voice |
| `technical-writing` | A layered standard for documentation, pull request descriptions and commit messages |
| `correct` | Finds the corrections you keep repeating in a project, and fixes each class you pick at the highest level that works: architecture, types, a check whose error names the fix, a test, and docs last |

### Writing

`unslop` holds numbered patterns, from AI vocabulary and filler to mannered prose and over-compression, and a section on adding soul.
Its rule numbers match those of the list it was ported from, so a removed rule leaves a gap.
Three rules differ from that list:

- Rule 14, against a colon in mid-sentence, is left out.
- Rule 13 allows a plain hyphen with a space on each side where a dash reads best.
- Rule 17 keeps the heading case a set of documents already uses.

`technical-writing` has four layers: Diátaxis modes, Google developer style sentences, Simplified Technical English instructions and Global English syntax.

### Correct

`correct` runs only when you type `/tutan:correct`.
It reads the project's recent commits, reverts and review comments, and what you said to agents in the project's own transcripts, through the plugin's `scripts/list-corrections.mjs`.
It never reads another project's transcripts.
It proposes the classes it found, with their evidence and the level it would fix each at, and changes nothing until you pick.
A check whose error names the fix is a compiler analyzer or a lint rule, a dependency test for a call that the project's architecture does not allow, a hook in the project's settings, or a CI script.
Each check it adds must refuse a real past mistake and accept correct code before it counts as done.

`correct` skips the two mistakes that the [hooks](#hooks) already refuse.
It keeps every hook it adds in the project's own `.claude/settings.json` and `.claude/hooks/`.
A mistake that agents repeat in every project goes in its reply, as a proposed hook for `tutan`.
For a fix in the types, it follows `tutan-dev:domain-implementation` when `tutan-dev` is installed.

### Hooks

`tutan` holds two rules at the tool call in every project where it is installed.
A refused call goes back to the agent with a reason that says what to change.
If a hook fails while it checks a call, it refuses the call and says so.

| Rule | What the hook refuses |
|---|---|
| No em dash | A Write or Edit that adds an em dash (U+2014) to a file, an em dash in a notebook cell, and a literal em dash in a Bash or PowerShell command |
| `unslop` before Markdown | A Write or Edit of a `.md`, `.mdx` or `.markdown` file until the agent making it has loaded `tutan:unslop` |

The em dash rule judges a Write or an Edit by what it adds, so a file that already holds em dashes can still be changed.
To search for em dashes from the shell, spell the character by its UTF-8 bytes, `$'\xe2\x80\x94'` in bash, or by its code, `[char]0x2014` in PowerShell.

For `unslop`, a section of the system prompt tells the main conversation to load `tutan:unslop` before the first prose a person reads.
The same section asks for `tutan:technical-writing` too, for documentation, pull request descriptions and commit messages.
A new subagent's task ends with the same note.
Each agent loads the skill for itself: with the Skill tool, as a typed `/tutan:unslop`, or by reading its file.
A fork carries what its parent loaded, and `/clear` unloads it.

A rule that belongs to one project, such as where changelog entries go, is a hook in that project's own settings, and `correct` adds it.

The hooks have limits:

- They do not check a file written through an MCP tool, or Markdown written by a shell command such as `echo "..." > notes.md`.
- They check that an agent loaded `unslop`, not that its text follows the skill.
  Commit messages, pull request bodies and replies get the system prompt's note alone.

The hooks use function hooks, an early-access Claude Code API.
On Claude Code 2.1.337, a live session refused an em dash in a Bash command.

## tutan-dev

`tutan-dev` has no pipeline: the docs are the only interface between its skills, so each one runs alone.

| Skill | Role |
|---|---|
| `domain-discovery` | Documents a domain with the user in `GLOSSARY.md`, `WORKFLOWS.md`, `QUESTIONS.md` and ADRs, and challenges vague terms as the conversation goes |
| `domain-implementation` | Turns those docs into constrained types, unions, outcome unions and pure workflows in any typed language, and lists where each language's compiler stops checking |
| `system-decomposition` | Splits a system by what will change, with evidence for each volatility, places every component in a layer, keeps the calls flowing down with a check that refuses a forbidden call, and records the map in `ARCHITECTURE.md` |
| `client-implementation` | Builds clients that only send commands, read state, listen to events and render every outcome, so each one can be thrown away and rebuilt |
| `resource-access` | Builds the adapters between the core and its resources: atomic business verbs, DTOs and stored versions behind the contract, and resource failures as domain cases |
| `utilities` | Keeps cross-cutting infrastructure in a layer that any code may call, and domain code out of `Utils` and `Helpers` |
| `liquid-software` | Shapes programs that people and agents reshape while they run: the shipped defaults are mods on the public API, and every change of state is a command in one catalog that a CLI and MCP tools reach. Eleven principles, L1 to L11, applied to a design, a new feature or an audit, recorded in `ARCHITECTURE.md` beside the layers, and proven by four tests: agent, clone, break and replay |
| `create-verification-skill` | Writes a project-local `verify-<app>` skill and seeds its feature map, then runs the skill's own steps once, end to end, before handing it over |
| `maintain-verification-skill` | Reads every feature's source in parallel with the `tutan-dev:feature-reader` agent, drives every feature live, and ends clean, changed or blocked |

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

### Verification

The generated skill lives in the project, at `.claude/skills/verify-<app>/`, and needs no plugin to run:

```
.claude/skills/verify-<app>/
├── SKILL.md          Proof status, then Launch, Doctor, Drive, Evidence, Cleanup, Helpers
├── features/
│   ├── README.md     Baseline, driving conventions, proof rules, entry contract, index
│   └── <feature>.md  Sub-features, entry points, the drive recipe, gotchas
└── scripts/          The helpers, growing into one small <app>-drive CLI
```

`create-verification-skill` takes the run commands from the repository's own docs, such as `README.md` and `CLAUDE.md`.
It drives a program through its own CLI when it ships one, and reads `WORKFLOWS.md` and `ARCHITECTURE.md` for the features to map.
`maintain-verification-skill` gives each feature file to its own `tutan-dev:feature-reader` agent, which reads the source, and then drives every feature in one live session.

The skill counts as proven only once its own steps ran from launch to cleanup and the evidence survived, under `.verify/<run-id>/`.
[`references/verify-skill.md`](plugins/tutan-dev/references/verify-skill.md) is the contract.
[`references/drive-recipes.md`](plugins/tutan-dev/references/drive-recipes.md) holds a recipe per surface: a program that ships its own CLI, web UIs, .NET desktop apps with their own renderer, Unity, CLIs and TUIs, HTTP services, and libraries.
Claude Code asks you to approve every write under `.claude/`, so run both skills in the foreground.

## Sources

The system design skills keep the ideas of Juval Löwy's *Righting Software* that pay in most systems: volatility-based decomposition, the layers, the call rules and the message as the application.
They leave out the service counts, the ratios and the numbered design documents.
`liquid-software` takes its principles from herdr-app's guide for agents and from Devo's rules.
[`plugins/tutan/NOTICE`](plugins/tutan/NOTICE) and [`plugins/tutan-dev/NOTICE`](plugins/tutan-dev/NOTICE) credit the text adapted from pstack and from Matt Pocock's skills.

Both plugins come from `tutan-v2`, which held all twelve skills in one plugin.
Before `tutan-v2`, the first `tutan` held the first versions of the writing and verification skills, Domain Modeling Made Functional and Löwy's Method as C# skills with review agents, and Unity fitness tests.
Git keeps it, and `git show 5dac24b:plugins/tutan` lists its last version.

## What the Skills Need

| Need | For | Notes |
|---|---|---|
| Node.js 18 or later | `correct` | Runs its transcript reader |
| `git`, and `gh` for a project on GitHub | `correct` | Reads recent commits, reverts and review comments; without `gh` it reads the history alone |
| Claude Code with function hooks | The [hooks](#hooks) | Function hooks are an early-access API; the hooks run on Claude Code 2.1.337 |
| A way to drive the app | The verification skills | The program's own CLI when it ships one, Playwright for a web UI, a pseudo-terminal for a TUI; a .NET app with its own renderer needs a command channel and a swapchain screenshot, and Unity a project copy or a player build; the generated skill names what is missing |

## Layout

```
plugins/tutan/
├── .claude-plugin/plugin.json
├── skills/          unslop, technical-writing and correct
├── hooks/           hooks.json and register.ts, which hold the em dash and unslop rules
├── types/           The session state the hooks keep, declared for the type checker
├── scripts/         The transcript reader correct runs
├── tsconfig.json    Type-checks the hooks against the API types Claude Code writes
└── NOTICE           The MIT notice for the text adapted from pstack

plugins/tutan-dev/
├── .claude-plugin/plugin.json
├── skills/          One folder per skill, with its own references
├── agents/          The feature-reader agent
├── references/      The verification contract, the drive recipes and the feature map example
└── NOTICE           The MIT notices for the text adapted from Matt Pocock's skills and from pstack
```

At the root, `.claude-plugin/marketplace.json` lists both plugins.

## Maintaining

- Run `claude plugin validate .`, `claude plugin validate plugins/tutan` and `claude plugin validate plugins/tutan-dev` before pushing.
- To try a change live, load the plugin's folder for one session with `claude --plugin-dir plugins/tutan` or `claude --plugin-dir plugins/tutan-dev`.
  For `tutan`, saving a file reloads the hooks.
  Claude Code then writes the API types to `plugins/tutan/.claude-plugin/types/`, which git ignores, and `npx -p typescript tsc -p plugins/tutan` type-checks the hooks.
- CI checks that every file checks out with LF on Windows.

## License

Both plugins are under the [MIT License](LICENSE).
`unslop`, `technical-writing`, `correct` and the verification skills adapt text from [pstack](https://github.com/cursor/plugins/tree/bf0c7cd80a/pstack), by Lauren Tan, and `domain-discovery` adapts text from [Matt Pocock's skills](https://github.com/mattpocock/skills/tree/f72828b/skills/engineering/domain-modeling).
Both are under the MIT License too, and each plugin's `NOTICE` says which of its files adapt which.
