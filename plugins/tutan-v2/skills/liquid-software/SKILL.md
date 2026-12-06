---
name: liquid-software
description: "Load before you design or build a desktop app, editor, developer tool, TUI, game editor or any other program that people or agents operate over time, and before you add a feature, panel, view, setting, command or shortcut to one, even a small one, and even when the user never mentions plugins, commands or agents. How each feature enters the program decides whether a person can change it without a fork and whether an agent can drive it, and fixing that later rewrites every feature. Also load it when the user mentions mods, plugins, extensibility, a command palette, scripting, hot reload or settings files, wants an app driven from the command line or from Claude, or asks how extensible or agent-ready a codebase is. It teaches liquid software: shipped defaults are mods on the public API, every change of state is a command in one catalog that a CLI and MCP tools reach, programs get errors instead of dialogs, and config files keep their last good version. Not for libraries, one-off scripts or headless services."
---

# Liquid Software

Liquid software is built for change.
Whoever uses it, a person or an agent, can reshape it while it runs, and a change cannot break it.

It stands on two pillars:

- **The defaults are mods.**
  Everything the program ships, such as the sidebar, the menus and the dialogs, is a mod built on the same public API that a user's mod gets.
  So a user replaces a default instead of working around it.
- **Everything is a command.**
  One catalog of typed commands is the only way to change state.
  Keys, menus, buttons, mods, scripts and agents all call it, so the program is also a CLI that an agent can operate.

The other principles make those two pillars safe to use every day.
This skill says "mod" for what a program may call a plugin, an extension or a panel.

The principles come from two programs built this way.
herdr-app (herdr.dev) is a terminal workspace whose own agent guide states them.
Devo is a developer tool with a small kernel, where every feature is a mod.
Their commands appear below as examples of the shape, not as APIs to copy.

## The Principles

Each principle has an ID, so a design, a plan or an audit can cite it.

### L1. Keep the Kernel Small: Features Are Mods

- The kernel finds, builds, hosts and checks mods, routes their calls, and keeps the state that must outlive them.
  Everything a person sees or uses is a mod.
- Add to the kernel only what no mod can do through the public API.
  When a mod needs something new, add it to the public API, not a private path for that mod.
- The kernel never names a feature and never imports a mod.

Every line in the kernel is a line that nobody can replace without a fork.

### L2. Nothing Shipped Is Special

- Write the defaults against the public mod API only: the sidebar, the tab bar, menus, dialogs, notifications, the status bar and the settings page.
- Grant power through a capability that a mod declares in its manifest, never through its ID or the folder it came from.
- Put the program's frame, such as the title bar and the menu bar, under the same contract, or keep it so thin that nobody needs to change it.

If the defaults use a private API, no user's mod can match them, and the private API grows instead of the public one.
herdr-app's guide says it plainly: "Nothing in the default interface is special: the spaces sidebar, the agents list, the tab bar, menus, dialogs and notifications are built from the same parts you have."

### L3. Clone a Default to Change It

- Ship the default mods and layouts read-only.
- A `clone` command copies a default into the user's folder under a new ID and records where it came from.
  The clone then replaces the default, through the layout or by taking its ID, and `status` says which one is active.
- Never ask a user to edit the shipped files.
  The next update overwrites them.

herdr-app has `mod.clone` and `layout.clone`.
Devo has `devo clone <mod> <new id>`.

### L4. Keep Mods Apart, and Give Each One a Brief

- A mod calls its own actions and the kernel.
  Mods never call each other and never import each other's files.
  Machinery that two mods need goes into the kernel's public API or a shared SDK package.
  Mods that must react to each other do it through the kernel's events and shared state.
- Give each mod one task.
  A mod that does two things is two mods.
- Give each mod a short brief, such as `AGENT.md` or `RECIPE.md`, that says what the mod is for.
  The code is then one build of a written intent, and an agent can change or rebuild the mod from the brief.

A mod that calls another mod breaks when the other one is cloned, disabled or replaced.
So L2 and L3 work only when mods stay apart.

### L5. One Command Catalog Is the Only Way to Change State

- Make every change of state a command in one catalog.
  Keys, menus, buttons, the command palette, mods, scripts, the CLI and agents call the same commands.
- The program's own lifecycle counts too.
  Quitting, hiding the window to the tray, opening a workspace and resetting to the defaults are commands, and the tray menu calls them like any other menu.
- Give each command:
  - a name in the form `noun.verb`, such as `tab.close`;
  - typed arguments, each marked required or optional;
  - a one-line description;
  - a result returned as data, and typed errors;
  - a read-only flag, when it changes nothing.
- Read arguments strictly.
  An unknown argument name is an error that lists the valid names.
  A command never falls back to "the current" target when the target is missing.
  A key or a menu item fills in the current target before it sends the command.
- A gesture in progress, such as a hover, a scroll or a drag, may stay inside its view.
  The change it ends in is one command.
- Log the commands that ran.
  Replaying the log must rebuild the same state, which proves that no change went around the catalog.

A change that goes around the catalog is a feature that no key, script or agent can reach, and a change that the log cannot replay.

### L6. A Program Never Gets a Dialog

- A command never opens a dialog, a picker or a confirmation.
  When an argument is missing, the command fails with an error that names it, whoever called it.
- When a person runs a command from a key, a menu or the palette with arguments missing, the client asks first, with a form or a picker built from the command's argument list.
  Then the client sends the whole command.
- When a command needs a person's choice to go on, it ends in an outcome that gives the choices, and the choice arrives as the next command.
  A command never waits for a person in the middle.
- Give each destructive command an argument that confirms it, such as `--confirmed true`.
  A client asks the person before it sets that argument, and a program sets it on purpose.

One modal dialog stops a script or an agent until a person clicks, and nothing in the log says why.
Because the command itself never asks, no new kind of caller can open a dialog by mistake.

### L7. The Running Program Is Driven From Outside

Ship a CLI that talks to the running program over a local channel, such as a named pipe, a Unix socket, or localhost with a token:

- `<app> do <command> <args>` runs a command and prints its result as JSON.
  A failure prints `{"error": ...}` and exits with a nonzero code.
- `<app> commands` prints the catalog with each command's arguments and description.
  It works with no window open, because the catalog is data.
- `<app> status` and `<app> ls` read the state back, including what the person is looking at: the focused view and the selection.
- `<app> shot <file.png>` saves the program's own frame as last drawn, not the desktop, even when the window is covered or minimized.
- `<app> logs <mod>` prints a mod's output and its errors.

Offer the same catalog to agents as MCP tools, one tool per command.
Read-only commands are marked as such, so an agent may run them without asking the person.
In Devo, each mod action is the tool `mcp__devo__<mod>__<action>`, and `devo call <mod>.<action> '<json>'` runs it from a shell.

An agent can operate only what it can call, read back and look at.

### L8. Configuration Is Plain Files, Applied Live

- Keep layouts, keys, settings, themes and the list of enabled mods in plain text files that the program watches and applies within a second.
- Ship every default that a person may want to change as a file, not as code: the default layout, the key table, the theme's colors.
- Keep the files that a person writes apart from the files that the program writes, such as the window position, the view state and caches.
  Never overwrite a person's edit with the program's copy.

A file is the one interface that a person, a script, git and an agent can all edit, compare and undo.

### L9. A Change Cannot Break the Program

- A file that does not read keeps its last good version in use, and the program writes the reason to `<name>.error` beside it.
  The error file goes away when the file reads again.
- A mod whose build fails keeps its last good build running, and the reason goes to an error file in the mod's folder.
- A corrupt state file is set aside under a new name, such as `shared.json.corrupt-<time>`, never deleted.
- `<app> check <mod>` builds the mod, type-checks it, loads it and renders it once with no window.
  It saves screenshots and exits with a nonzero code and the exact error when anything fails.
  Mod code can ask whether it runs in a check, and skip side effects then.
  A mod is not done until its check passes and someone has opened the screenshots.
- One escape key that nothing can rebind sets the layout and keys back to the defaults.
  It moves the person's files aside, such as to `keys.json.reset-<time>`, instead of deleting them.
  The key cannot be rebound, but it still runs a command, such as `app.reset`, so a script and an agent can reset the program too.
- The person decides how far an agent may change the program, in steps such as `look`, `enable` and `create`.
  The program enforces that scope where the change happens, and each refusal says why.

People and agents change the program all day.
A typo must cost one error file, not the person's layout or their session.

### L10. It Describes Itself, From the Running Version

- On every start, write the agent guide (`AGENTS.md`), the API's type files and a manual (`<app> --skill`) from the running catalog, the mod API and the file formats.
- Mark each one as generated, and never keep a second, hand-written copy of the command table.

A hand-written command table drifts from the code, and an agent that reads it calls commands that no longer exist.

### L11. State Outlives the Window

- Run long-lived work, such as terminals, sessions, servers and open documents, in a core process.
  The window is one client of it, beside the CLI and the agents.
- Reload only what changed.
  An edit to a view does not restart its mod's server, and a mod keeps its state as data across a rebuild.

herdr-core keeps every terminal alive while herdr-app closes or updates.
A window that owns the state turns every crash, update and reload into lost work.

## Scale the Principles to the Program

Cost decides the order, not whether a principle applies.
The two pillars are cheap at the first commit and a rewrite of every feature's entry point later.

- **From the first commit, in any program that people or agents operate:**
  the catalog (L5), commands that never ask (L6), `do`, `commands` and `status` (L7), settings as a watched file (L8) with a last good version and an error file (L9), and a generated command list (L10).
  Write the defaults against the API a user's mod would get (L2), even before the program can load a user's mod.
- **When the program has views that a person will want to change or add, which most programs with a UI do:**
  the mod loader with hot reload (L1), `check` (L9), `clone` (L3) and a brief per mod (L4).
- **When work must survive the window, or several clients share it:**
  the core process (L11).
- **For a CLI with no UI:**
  its subcommands are the catalog.
  Give them `--json` output, typed errors and nonzero exit codes, generate `commands` from the parser, and keep config in files with a last good version.

When you defer a principle, write down which one and why, in the design or in your reply.
A deferral is then a decision that someone can revisit, not a gap that nobody saw.

## Design a New Program

1. List what a person sees and does in the program.
   Each thing a person sees is a mod (L1, L2).
   Each thing a person does is a command (L5).
2. Draw the kernel boundary.
   List what the kernel owns, and for each item, why no mod can do it through the public API.
3. Write the command catalog: name, arguments, result, errors and the read-only flag.
4. Define the mod contract: the manifest, the API a mod gets, the capabilities it may declare, and how the kernel loads, reloads and checks it.
5. List the files, who writes each one, when the program applies it, and what it does with one that does not read.
6. Define the way in from outside: the channel, the CLI's verbs, the MCP tools and `shot`.
7. Define the safety: `check`, the escape key, and the steps of an agent's scope.
8. Say what the program generates about itself, and when.
9. Say which process owns which state.
10. Take the four tests below as the design's acceptance criteria.

Write the design with [references/design-template.md](references/design-template.md).
Show the user the kernel boundary and the command catalog before you write code.
They are the contract that every mod and every agent depends on.
When nobody can answer, as in an unattended run, go on with your best choice, and list each choice you made alone under the design's open questions.

## Implement or Extend

To add a feature:

1. Read what exists first: run `<app> commands` and `<app> status`, or read the catalog and the mods.
   If a mod already does the task, extend it or clone it, instead of copying its code.
2. Put the feature in a mod: a new one, or the one whose task it is.
   Change the kernel only when no mod can do it through the public API, and then widen the public API.
3. Make each change of state a command in the catalog, with typed arguments, a description and the read-only flag where it fits.
   The feature's buttons, menu items and keys call that command.
4. When an argument is missing, the command returns an error that names it.
   A form or a picker for the feature lives in the client, and asks before the client sends the command.
5. Put the feature's settings in the settings file, with their defaults in a shipped file, and apply them live.
6. Keep the feature's lasting state in a plain file that the kernel or the mod owns.
7. Write or update the mod's brief.
8. Run `check`, and open its screenshots.
   Then drive the feature from a shell with `do`, read it back with `status`, and look at it with `shot`.
   A feature that only a click has run is not proven reachable.
   When the program has no `check`, `do` or `shot` yet, say so in your reply, and test the new commands by calling the catalog directly.
9. Make sure the generated guide and command list include the new commands.
   When the command list is still written by hand, add the new commands to it.

In code that is not liquid yet, build the new feature the liquid way anyway, and do not copy the old pattern because the codebase uses it.
Register the new command even when the old buttons beside it call a service directly.
Rebuilding the whole program is a decision for the user, so list the gaps you met in your reply, with file and line, and leave them.

Stop and reconsider when you are about to write one of these:

| You are about to write | Write this instead |
|---|---|
| A check of a mod's ID, such as `if (mod.id === "sidebar")` | A capability that the mod declares in its manifest |
| A button handler that changes state or calls a service | A call to a command |
| A second channel between the view and the core beside the command channel | The command channel |
| A dialog, a picker or `confirm()` inside a command | An error that names the missing argument, and a form in the client that asks first |
| An import from another mod | A kernel API, an event or shared state |
| Settings read once at start | A watched file |
| `catch` that returns the defaults for a file that does not read | The last good version and an error file |
| A constant that a person may want to change | A setting in the file |
| A table of commands in a document | A command list generated from the catalog |

## Audit Existing Code

To measure how far a program is from these principles, read [references/audit.md](references/audit.md) and follow it.
The audit grades each principle as holds, partial, missing or not needed, with file and line evidence.
It then orders a plan by leverage, and gives each plan item a check that an agent can run from a shell.

## Prove It With Four Tests

Use these tests as a design's acceptance criteria, as the "done when" of a plan item, and as an audit's probes.

1. **The agent test.**
   An agent with no other context lists the commands from a shell, does the task, reads the state back and saves a picture of the program, with no key and no click.
2. **The clone test.**
   A person replaces a default, by cloning and changing it, without touching the program's source, and `status` shows the clone in use.
3. **The break test.**
   Break the settings file and put a syntax error in a mod.
   The program keeps running on the last good versions, an error file beside each one says why, and both error files go away when the files are fixed.
4. **The replay test.**
   Replaying a session's command log rebuilds the same state.

## Work With the Other Skills

- `tutan-v2:system-decomposition` splits a system by what will change and places each component in a layer.
  This skill shapes how the program is extended, driven and configured.
  Load both for a new system.
- `tutan-v2:client-implementation` keeps each client trivial: it sends commands, reads state and renders outcomes.
  In liquid software, every view, menu, key, CLI verb and MCP tool is such a client of the one catalog.
- `tutan-v2:domain-implementation` implements what a command does inside.
  A command's arguments are good candidates for its constrained types, and its errors and outcomes for its unions.
- `tutan-v2:utilities` holds the machinery that L8 and L9 need, such as watching a file and keeping its last good version, in a layer that every mod may call.
