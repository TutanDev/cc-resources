# Design Template

Copy this outline into the design document, such as `docs/DESIGN.md`, and fill each section.
Keep the section names, so a reader can find the same thing in every liquid design.
The L-numbers refer to the principles in `SKILL.md`.

Keep every section, even a short one.
When the program defers a principle, the section says so, and why, in one sentence.

---

```markdown
# <Program> design

<Two or three sentences: what the program is for, who operates it, and what a person does with it most days.>

## What a person sees and does

| A person sees | Mod | A person does | Command |
|---|---|---|---|
| <the tab bar> | `tabs` | <close a tab> | `tab.close` |

## Kernel (L1)

The kernel owns only these:

| The kernel owns | Why no mod can do it |
|---|---|
| <finding, building and loading mods> | <a mod cannot load itself> |
| <the command catalog and the router> | <every caller, mods included, must reach one catalog> |
| <the state that outlives a mod: ...> | <...> |

The kernel never names a feature and never imports a mod.

## Mods (L2, L3, L4)

### The mod contract

- **Folder:** <`mods/<id>/`, and what goes in it>
- **Manifest:** <`mod.json`: id, description, place, capabilities>
- **API a mod gets:** <the functions and events, and nothing else>
- **Capabilities a mod may declare:** <each capability and what it unlocks>
- **Load and reload:** <when the kernel rebuilds a mod, and what survives a rebuild>
- **Brief:** <`AGENT.md`: what the mod is for>

### The shipped mods

| Mod | Its one task | Capabilities |
|---|---|---|
| <sidebar> | <...> | <none> |

The shipped mods use only the contract above.
They are read-only, and `<app> clone <mod> <new id>` copies one into <the user's folder>.
<How a clone replaces the default, and how `status` shows which one is active.>

Mods never call each other.
<What mods share through the kernel: events, shared state.>

## Commands (L5, L6)

| Command | Arguments | Result | Errors | Read-only |
|---|---|---|---|---|
| `tab.close` | `id: string` (required), `confirmed: boolean` (optional) | `{ id }` | `UnknownTab`, `NotConfirmed` | no |
| `tab.list` | `space: string` (optional) | `Tab[]` | `UnknownSpace` | yes |

- **Missing arguments:** the command refuses with an error that names them, whoever called it.
  <Which clients ask a person first, and with what form or picker.>
- **Choices:** <each command that needs a person's choice to go on, the outcome that gives the choices, and the command that takes the answer>.
- **Strict arguments:** an unknown argument name is an error that lists the valid names.
- **Destructive commands:** <which ones, and the argument that confirms each>.
- **Log:** <where the command log goes, and how a session replays from it>.

## The way in from outside (L7)

- **Channel:** <named pipe, Unix socket, or localhost with a token, and where its address is written>.
- **CLI:**
  - `<app> do <command> <args>`: the result as JSON, or `{"error": ...}` with exit code 1.
  - `<app> commands`: the catalog, with no window open.
  - `<app> status` and `<app> ls`: <what they report, including the focus and the selection>.
  - `<app> shot <file.png>`: <how the program captures its own frame>.
  - `<app> logs <mod>`: <...>
  - `<app> check <mod>`: see Safety.
- **MCP:** <how each command becomes a tool, and how read-only tools are marked>.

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
- **Escape key:** <the key, what it resets, and where the person's files go>.
- **Agent scope:** <the steps, where the person sets them, and where the program enforces them>.

## What the program generates about itself (L10)

| File | Generated from | When |
|---|---|---|
| `AGENTS.md` | the catalog, the mod API and the file formats | every start |
| `<api>.d.ts` | the mod API | every start |

## State (L11)

| State | Owned by | Survives |
|---|---|---|
| <running terminals> | <the core process> | <window close, update, mod reload> |

## Deferred

| Principle | Why it waits | What brings it back |
|---|---|---|
| <L11: a core process> | <nothing outlives the window yet> | <a second client> |

## Open questions

| Question | The choice made for now | Why |
|---|---|---|

## Acceptance

1. **Agent test:** <the exact shell steps an agent runs for this program's main task>.
2. **Clone test:** <which default a person clones, and what they change>.
3. **Break test:** <which file to break, which mod to break, and the error files expected>.
4. **Replay test:** <the session to record and the state to compare>.
```
