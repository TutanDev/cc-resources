# ARCHITECTURE.md for a Liquid Program

A liquid program keeps one map, `ARCHITECTURE.md` at the repository root.
It holds the volatilities and the layers that `tutan-dev:system-decomposition` places, and the liquid sections below.
When the user names another file, such as `docs/DESIGN.md`, write the same sections there.
Keep the section names, so a reader finds the same thing in every liquid program.
The L-numbers refer to the principles in `SKILL.md`.

- Keep every section, even a short one.
- Each domain command is specified once, in `WORKFLOWS.md`.
  The catalog here names the domain commands, and specifies the program commands and the queries in full.
  When the project keeps no `WORKFLOWS.md`, the catalog specifies every command.
- A principle the program defers goes under **Deviations**, with why it waits and what brings it back.
- A choice made without the user is written here like any other, and recorded in `QUESTIONS.md`, marked `Assumed:`, until the user confirms it.

---

```markdown
# <Program> architecture

<Two or three sentences: what the program is for, who operates it, and what a person does with it most days.>
Core workflows: <the few that are the reason the program exists>.

## Volatilities

<As `tutan-dev:system-decomposition` writes them.>

## Kept as Data

<As `tutan-dev:system-decomposition` writes them.>

## Components

### Clients

The shipped mods, each with one task, written against the mod contract below and nothing else:

- **Tab Bar** mod (`mods/tab-bar`): shows the tabs of the current space and switches between them.
  Capabilities: none.
- **<Mod>** mod (`<folder>`): <its one task>.
  Capabilities: <each capability it declares>.

The other clients:

- **CLI** (`<app>`): the way in from outside, below.
  Scripts and agents use it.
- **MCP tools**: one per catalog entry.

### Workflows, Decisions, Resource Access and Resources

<As `tutan-dev:system-decomposition` writes them.
The files under Files are resources, and the code that reads each one is resource access.>

### Utilities

- **Dispatcher**: routes every command and query of the catalog, authenticates the caller, measures each command and writes the command log.
- **Mod host**: finds, builds, loads and reloads the mods.
- **File watcher**: applies the files live, and keeps the last good version of each.

## Kernel (L1)

The kernel owns only these:

| The kernel owns | Why no mod can do it |
|---|---|
| <finding, building and loading mods> | <a mod cannot load itself> |
| <the catalog and the dispatcher> | <every caller, mods included, must reach one catalog> |
| <the state that outlives a mod: ...> | <...> |

The kernel never names a feature and never imports a mod.

## Mod Contract (L2, L3, L4)

- **Folder:** <`mods/<id>/`, and what goes in it>
- **Manifest:** <`mod.json`: id, description, place, capabilities>
- **API a mod gets:** <the commands and queries it may call, the events it may listen for, and nothing else>
- **Capabilities a mod may declare:** <each capability and what it unlocks>
- **Load and reload:** <when the kernel rebuilds a mod, and what survives a rebuild>
- **Brief:** <`AGENT.md`: what the mod is for>

The shipped mods use only this contract.
They are read-only, and `<app> clone <mod> <new id>` copies one into <the user's folder>.
<How a clone replaces the default, and how `status` shows which one is active.>

Mods never call each other.
They react to each other through the events that commands return, and read each other's state with queries.

## Catalog (L5, L6)

Every change of state is a command in this catalog, and keys, menus, buttons, mods, the CLI and agents all call the same commands.
A query changes nothing, and the catalog marks it read-only.

Domain commands, specified in `WORKFLOWS.md`: <`order.place` (Place Order), ...>.

Program commands and queries:

| Entry | Arguments | Result | Errors | Read-only |
|---|---|---|---|---|
| `tab.close` | `id: string` (required), `confirmed: boolean` (optional) | `{ id }` | `UnknownTab`, `NotConfirmed` | no |
| `tab.list` | `space: string` (optional) | `Tab[]` | `UnknownSpace` | yes |

- **Missing arguments:** the command refuses with an error that names them, whoever called it.
  <Which clients ask a person first, and with what form or picker.>
- **Choices:** <each command that needs a person's choice to go on, the outcome that gives the choices, and the command that takes the answer>.
- **Strict arguments:** an unknown argument name is an error that lists the valid names.
- **Destructive commands:** <which ones, and the argument that confirms each>.
- **Log:** <where the dispatcher writes the command log, and how a session replays from it>.

## Way In (L7)

- **Channel:** <named pipe, Unix socket, or localhost with a token, and where its address is written>.
- **CLI:**
  - `<app> do <command> <args>`: the result as JSON, or `{"error": ...}` with exit code 1.
  - `<app> commands`: the catalog, with no window open.
  - `<app> status` and `<app> ls`: <what they report, including the focus and the selection>.
  - `<app> shot <file.png>`: <how the program captures its own frame>.
  - `<app> logs <mod>`: <...>
  - `<app> check <mod>`: see Safety.
- **MCP:** <how each catalog entry becomes a tool, and how the query tools are marked read-only>.

## Files (L8)

| File | Written by | Applied | When it does not read |
|---|---|---|---|
| `settings.json` | the person | live | the last good version stays, the reason goes to `settings.json.error` |
| `keys.json` | the person | live | same |
| `layouts/<name>.json` | the person | live | same |
| `view.json` | the program | at start | <...> |

<Which defaults ship as files, and where.>

## Safety (L9)

- **Check:** `<app> check <mod>` <builds, type-checks, loads and renders once with no window, saves screenshots to ..., exits nonzero with the error>.
  <How mod code knows it runs in a check.>
- **Broken mod:** <the last good build keeps running, and the reason goes to ...>.
- **Corrupt state:** <where a corrupt state file is set aside>.
- **Escape key:** <the key, the command it runs, what it resets, and where the person's files go>.
- **Agent scope:** <the steps, where the person sets them, and which commands check them>.

## Generated (L10)

| File | Generated from | When |
|---|---|---|
| `AGENTS.md` | the catalog, the mod API and the file formats | every start |
| `<api>.d.ts` | the mod API | every start |

<The test that compares the catalog's names with `WORKFLOWS.md` and the catalog above.>

## Processes (L11)

| State | Owned by | Survives |
|---|---|---|
| <running terminals> | <the long-lived process> | <window close, update, mod reload> |

## Deviations

- <A call rule the code breaks on purpose, with its reason, and its ADR when it has one.>
- <L11, a long-lived process: deferred until a second client needs it, because nothing outlives the window yet.>

## Enforcement

<As `tutan-dev:system-decomposition` writes it.>

## Acceptance

1. **Agent test:** <the exact shell steps an agent runs for this program's main task>.
2. **Clone test:** <which default a person clones, and what they change>.
3. **Break test:** <which file to break, which mod to break, and the error files expected>.
4. **Replay test:** <the session to record and the state to compare>.
```
