# Audit a Program Against the Liquid Principles

The audit answers one question: how far is this program from one that a person or an agent can reshape while it runs, and that a change cannot break?
It grades each principle in `SKILL.md` with file and line evidence, names the past decisions that a gap comes from, and orders a plan by leverage.

Read the code.
Run the program only when the user asks, or when a claim cannot be settled from the code, and say in the report which findings you reproduced and which you reasoned from the code.

## 1. Map the Program

Before you grade anything, find:

- the entry points: the process that starts, the window it opens, and any other process;
- every path from a key, a menu item, a button and a script to a change of state;
- the extension points: what loads a plugin, a panel or a project's code, and what that code may call;
- the built-in parts of the UI, and how each one is registered;
- every place that reads configuration, and when;
- where long-lived state lives, and what happens to it when the window closes;
- any document that lists commands, keys or settings by hand.

## 2. Probe Each Principle

The hints are starting points for a search, not a complete list.
Adapt them to the program's language and framework.

| Principle | Look for | Search hints |
|---|---|---|
| L1 Small kernel | Feature names in the host; the host importing a mod | The host's imports; feature words in the host's folder |
| L2 Nothing shipped is special | Built-ins compiled into the host while a user's mods load from files; a power granted by ID; a registration that refuses a user's mod whose ID a built-in has; frame parts drawn outside the mod contract | `id ===`, `id ==`, `.Id ==`, `isBuiltin`, `builtin`, `internal`, `privileged`, a duplicate-ID error |
| L3 Clone a default | A way to copy a default; shipped files a user is told to edit | `clone`, `copy`, the install folder in docs |
| L4 Mods apart | One mod importing or calling another | Relative imports across mod folders; calls to another mod's actions |
| L5 One catalog | Whether a catalog exists; every change that goes around it; a second grammar; a command log that replays | Handlers that call services or mutate state; IPC channels beside the command channel, such as `ipcMain.handle(`; message types that carry edits |
| L6 No dialogs for programs | Dialogs, pickers and confirmations inside a command handler; whether a client asks before it sends a command | `dialog.`, `showOpenDialog`, `showMessageBox`, `MessageBox`, `OpenFileDialog`, `prompt(`, `confirm(`, `DisplayDialog` |
| L7 Driven from outside | A listener the program opens; a CLI that reaches the running program; a command list, a status and a screenshot of the UI | `listen(`, `createServer`, `NamedPipeServerStream`, `net.`, `stdin`, `--run`, `screenshot`, `capture` |
| L8 Files applied live | Config read once at start; watched files; config written back over a hand edit; defaults in code | `readFileSync`, `File.ReadAllText`, `watch(`, `FileSystemWatcher`, `chokidar`, enums for themes, key tables in code |
| L9 Change is safe | What happens when a config file or a mod does not read; where errors go; a check; an escape key; an agent's scope | `catch` near `JSON.parse` or a deserializer; `return defaults`; `console.warn`; `.error` files |
| L10 Describes itself | Hand-written command tables; generated guides; a `WORKFLOWS.md` whose commands differ from the catalog's | Command names in `.md` files, compared with the catalog |
| L11 State outlives the window | What owns long-lived work; what the window's close does | `window-all-closed`, `OnApplicationQuit`, `Dispose`, a kill of child processes on close |

For L10, compare the hand-written table with the catalog, and list each command that one has and the other lacks.

## 3. Grade Each Principle

Give each row one state:

- **Holds:** the code does what the principle says, everywhere you looked.
- **Partial:** it holds for some paths and not others.
  Name both.
- **Missing:** nothing in the code does it.
- **Not needed:** the program has no use for it yet, such as L11 in a program whose work ends with its window.
  Say what would make it needed.

Every grade cites a file and line, or a symbol a reader can search for.
Write the gap in one sentence, in the program's own names.

## 4. Find the Decisions Behind the Gaps

Some gaps are choices that someone made on purpose.
Look for ADRs, the **Deviations** of `ARCHITECTURE.md`, plan documents and comments that justify the code at a gap.
A gap that a recorded decision made goes under "Decisions this audit reopens", with the decision's own words, not under the plan as a fix.
Closing it is a new decision, and the user makes it.

## 5. Note the Defects

While you read, you find bugs that are not gaps in a principle, such as a crash, a race or a lie in a comment.
List each one with where it is, and the plan item it blocks, if any.
Mark each one as reasoned from the code until someone reproduces it.

## 6. Order the Plan by Leverage

Use this order unless the program's state gives a reason to change it, and then say why:

1. **One catalog (L5).**
   Build the catalog first if the program has none.
   Every later item hangs on it.
2. **The way in from outside (L7):** `do`, `commands`, `status` and `shot`.
   After this item, an agent can check every later item from a shell.
3. **No dialogs for programs (L6).**
   Until this item lands, a script that reaches a dialog stops the way in.
4. **Close the side doors (L5),** and keep a command log that replays.
5. **The defaults are mods (L1, L2, L3, L4).**
   This item is usually the largest.
6. **Files applied live, with a last good version and an error file (L8, L9).**
7. **A headless `check` (L9).**
8. **It describes itself (L10).**
9. **State outlives the window (L11),** only when it is needed.

Give each item a short list of what changes, in the program's names, and one "Done when" line.
Write each "Done when" as something an agent can check from a shell, and reuse the four tests in `SKILL.md` where they fit.
Every item in the plan has its "Done when".
A principle that you leave for later is not a plan item: list it under "Later", with what would make it needed.
Put each defect that blocks an item before that item.

## 7. Write the Report

Write the report where the project keeps its plans, or at the path the user gave.
Use this outline:

```markdown
# <Program>: liquid software audit

<Three to five sentences: what already holds, what keeps the program rigid, and what the plan does first.>

<The date, and which findings were reproduced at runtime and which were reasoned from the code.>

## 1. Where it stands

### The defaults are mods

| Principle | State | Where |
|---|---|---|
| L1 ... | Holds | `<file>:<line>`: <one sentence> |

### Everything is a command

| Principle | State | Where |
|---|---|---|

### The rest

| Principle | State | Where |
|---|---|---|

## 2. Decisions this audit reopens

| Gap | Decision | What reopening it asks |
|---|---|---|

## 3. The plan

### 1. <Item>

- <What changes>

Done when <an agent checks ... from a shell>.

### Later

| Principle | What would make it needed |
|---|---|

## 4. Defects found

| Defect | Where | Blocks |
|---|---|---|
```
