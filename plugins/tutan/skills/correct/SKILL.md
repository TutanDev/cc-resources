---
name: correct
description: Find the mistakes agents keep repeating in this project and make each one impossible. Try architecture first, then types, then a check whose error names the fix (a compiler analyzer, a lint rule, a dependency test or a project hook), then a test, and write docs last. Prove each new check fails on a real past mistake and accepts correct code. Use for /tutan:correct, and again each time the person has to correct an agent for something it was told before.
disable-model-invocation: true
---

# Correct

The person keeps correcting agents in this project for the same mistakes.
Change the project so the next agent cannot make them.

Assume every contributor is an agent that sees only the files it opened, copies the nearest example, and takes the shortest path that compiles.
Design the project so a change that looks right from one file is right for the whole project.

## 1. Find the mistakes

Read these, newest first:

- **What the person said to agents here.**
  From the project's root, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/list-corrections.mjs"`.
  It prints each message the person typed, and each tool call they refused with a reason, after the tool calls the agent made just before it.
  Add `--since YYYY-MM-DD` or `--max N` when the list is long.
  It reads this project's transcripts and no other project's.
  Do not read another project's transcripts in any other way either: they hold private conversations about unrelated work.
- **Recent commits and reverts:** `git log --since=<date> --stat`, `git log -i --grep=revert`, and commits that undo part of an earlier one.
- **Review comments:** on GitHub, `gh pr list --state all --limit 30`, then `gh pr view <number> --comments` on the ones with a discussion.
  A review agent's findings count too, in the transcripts or in a report the project keeps.
- **What the agents were told:** `CLAUDE.md`, `AGENTS.md`, `.claude/rules/`, and comments in the code that explain a workaround.

## 2. Group them into classes

A class is one kind of mistake that shows up in different places, such as "edits a generated file" or "throws for an expected failure".
A class counts once it has happened twice.
Keep the evidence for each class: the date, the session or commit, and what the person said.
A correction the person gave once is not a class, nor one that a check added since already refuses.

The tutan plugin already refuses two mistakes in every project: an em dash in anything written, and a Markdown write before the agent loaded `tutan:unslop`.
Those are not classes here.

## 3. Pick the highest level that works

1. **Architecture.**
   Give each piece of state one owner and each task one supported way.
   Hide internals so the wrong import fails.
   Replace hand-synced lists with one source of truth.
   Delete old ways and dead code an agent would copy.
   Wrap an API that is easy to misuse, such as React's `useEffect`, in a narrow API that holds its few correct uses, and refuse the raw API outside the wrapper with a check whose error names the wrapper.
2. **Types**, so the bad state cannot be written.
   Use a constrained type that only a constructor which checks the value can build, a closed union for a value that is one of a fixed set of cases, or one type per stage of a lifecycle.
   If the `tutan-dev` plugin is installed, follow `tutan-dev:domain-implementation`.
3. **A check whose error names the fix**, run where the mistake is made:
   - a compiler analyzer or a lint rule, for a mistake the compiler or the linter can see, such as a Roslyn analyzer in C#;
   - a dependency test, for a call between components or layers that the project's architecture does not allow, such as one that `ARCHITECTURE.md` forbids, named under its **Enforcement** section when it has one;
   - a hook in this project's `.claude/settings.json`, for a mistake in how an agent uses its tools here, such as a file it must not touch, a command it must not run or text it must not write, placed as step 5 says;
   - a CI script, for anything else.

   If the pattern is already common, fail only when a change adds more of it, and plan to remove the old copies: each copy left in place is an example that the next agent copies.
4. **A test of the behavior.**
   Fix or delete any test that still passes when the behavior it checks breaks, or that fails when only the internals change.
5. **Docs or an agent rule**, last, and only for a judgment call.
   Nothing fails when an agent skips them.
   Give the rule an example of the mistake, taken from the evidence, and put the rule where an agent reads it before it makes the mistake.

For each class, say why each level above the one you picked does not work.

## 4. Ask

Show the person each class, most frequent first, with its evidence, the level you picked and why no higher level works.
Wait for their pick before you change anything.

## 5. Fix and prove

For each class the person picks:

- Make the change.
- Prove that each new check fails on a real past mistake.
  Replay the mistake from its evidence, such as the edit in the transcript or the commit a revert undid, and show the check refusing it.
  A check that has never refused a real mistake is not done.
- Prove that each new check accepts correct code.
  Run it on the whole project, and on the correct change that followed the mistake, such as the fix after a revert.
  Each hit in the project is an old copy of the mistake, or a sign that the check is too broad.
  Narrow a check that refuses correct code to the class it was written for: one correction is not a rule for every case that looks like it.
- Run the check the same way locally and in CI.
- Delete the instructions in `CLAUDE.md`, `AGENTS.md` or `.claude/rules/`, and the code comments, that only warned about the mistake: the check now refuses it, with an error that names the fix.
  The rule table keeps its one line, as step 6 says.
- Put an exception on the offending line, with a reason, an expiry date and the person's approval.
- Commit only when the person asks, one class per commit.

Everything you change is in this project, and a hook is no exception:

- Register the hook in this project's `.claude/settings.json`, which git commits, so every agent and every clone of the project gets it.
- Keep its script in this project, under `.claude/hooks/`, and run it as `"$CLAUDE_PROJECT_DIR"/.claude/hooks/<script>`, so it works from any folder and on any machine.
  In a hook that runs in PowerShell, write `$env:CLAUDE_PROJECT_DIR`.
- Never write to `~/.claude/settings.json`, `~/.claude/hooks/`, managed settings or a plugin's folder: those reach every project on the machine.
- Never write to `.claude/settings.local.json` either: git ignores it, so the hook reaches this machine alone.
- A mistake that agents repeat in every project is not this skill's to fix.
  Give it in your reply as a proposed hook for the tutan plugin, with its refusal text and the past mistake it would refuse, and change nothing outside this project.

Before you reply, check the full path of every file you changed: each one is inside this project.

## 6. Keep the rule table

The project's agent instruction file keeps a table that pairs each rule with what enforces it, and says so where nothing does.
Add the rule when you fix its class, with what now enforces it.
When a rule in the table had nothing enforcing it and its mistake happened again, that is a repeat: fix it at the highest level in the same change.
Drop a rule once its mistake can no longer happen.

## Reply

For each class: its evidence, the level you picked, why no higher level works, and the check that now refuses it, with the past mistake it refused and the correct change it accepted.
List every file you changed, by its path in this project.
