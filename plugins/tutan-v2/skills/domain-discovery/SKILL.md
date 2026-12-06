---
name: domain-discovery
description: "Discovers and documents a domain with the user: its language in GLOSSARY.md, its behavior in WORKFLOWS.md, what is still unknown in QUESTIONS.md, and hard-to-reverse decisions as ADRs, challenging vague or conflicting terms as the conversation goes. Use when a feature or business process needs understanding before code, when terms are unclear or overloaded, when splitting bounded contexts or running event storming, or when writing or editing any of those files. Not for writing domain code: that is tutan-v2:domain-implementation."
---

# Domain Discovery

Build and sharpen the domain model while you talk with the user, and write it down the moment a piece of it settles.
This is the active discipline: challenge terms, invent edge-case scenarios, find what nobody knows yet, and record each answer where the next reader looks for it.
Reading `GLOSSARY.md` for names is not this skill.
Any skill can do that.
Load this skill when the model itself changes.

The docs are the specification that `tutan-v2:domain-implementation` turns into types.
They are where people agree on the domain, and the types are where the code enforces it.
A guess written into them reads as a fact to every later reader, so record only what the user said or confirmed, and turn every gap into a question.

## The Domain Docs

Each file answers one question, so each reader opens only the file they need.

| File | Answers | Never holds |
|---|---|---|
| `GLOSSARY.md` | What is each thing called, and what is it? | Rules, steps, implementation details, open questions |
| `WORKFLOWS.md` | What happens, in what order, under which rules, with which outcomes? | Code, technology names, storage or transport details |
| `QUESTIONS.md` | What does nobody know yet, who can answer it, and what does it block? | Answers: an answer moves to the file it belongs in |
| `docs/adr/NNNN-slug.md` | Why was a hard-to-reverse choice made? | Decisions that fail the ADR bar below |

Each file has a format reference:

- [references/glossary-format.md](references/glossary-format.md)
- [references/workflows-format.md](references/workflows-format.md)
- [references/questions-format.md](references/questions-format.md)
- [references/adr-format.md](references/adr-format.md)
- [references/context-map-format.md](references/context-map-format.md), for a repository with more than one bounded context

The files link to each other by name, never by copy:

- Every term in bold in `WORKFLOWS.md` has a `GLOSSARY.md` entry.
- Every rule in `WORKFLOWS.md` has an ID (`R1`), which the code later names in its error cases and tests.
- Every gap points at a question ID (`Q3`) where it blocks, until the answer replaces the ID.
- Code that would look wrong without its reason points at an ADR (`ADR-0007`).
- A workflow that uses a shared workflow says what each of its outcomes means, so a new outcome shows every workflow that must decide.

`WORKFLOWS.md` is the catalog of every change the domain accepts, whoever starts it: a person, a scheduled job, an import or another system.
A change that the code makes with no entry here is either a gap in the docs or a side door in the code.

### Where the Files Live

Most repositories hold one bounded context:

```
/
├── GLOSSARY.md
├── WORKFLOWS.md
├── QUESTIONS.md
└── docs/
    └── adr/
        └── 0001-event-sourced-orders.md
```

When a `CONTEXT-MAP.md` exists at the root, the repository has several contexts, and the map says where each one keeps its files:

```
/
├── CONTEXT-MAP.md
├── docs/adr/                  ← decisions that span contexts
└── src/
    ├── ordering/
    │   ├── GLOSSARY.md
    │   ├── WORKFLOWS.md
    │   ├── QUESTIONS.md
    │   └── docs/adr/
    └── billing/
        └── ...
```

A `GLOSSARY-MAP.md` from an earlier convention is a context map under another name.
Read it as one, and keep its name.

Create each file the first time it has content, not before.
When the current topic belongs to one context of several, work in that context's files.
If you cannot tell which context it belongs to, ask.

## During a Conversation

### Challenge Terms Against the Glossary

When the user uses a term in a way that conflicts with `GLOSSARY.md`, say so at once.
"The glossary defines **Cancellation** as the whole order being withdrawn, but you seem to mean one line. Which is it?"
A conflict left alone becomes two meanings in the code.

### Sharpen Fuzzy Words

When a vague or overloaded word is about to become a term, a workflow step or a rule, propose a precise term.
"You say 'account': do you mean the **Customer** or the **User**? Those are different things."
Let a passing word go when nothing will be built on it.
When several words need sharpening at once, ask about them together instead of stopping the user at each one.

When the user describes something that has no name at all, say in one plain sentence what happens, then propose a name.
Prefer a name that already means that thing to the domain experts or to developers over a new word.
"Someone asks for a permanent change to the system" is a command, a word developers already know.

### Name Commands After the Intent

When the user describes a change as "update", "edit" or "save", ask what they are trying to do.
"Update restaurant" can hide "rename", "relocate" and "change opening hours", and each has its own rules and its own outcomes.
Give each intent its own command.
The commands can share steps, and their names still record what the user meant.
A record of what people did is only useful when it says what they meant to do.

### Ask Who Runs It

When more than one kind of actor can start a workflow, ask whether the rules and the outcomes are the same for each.
An inspector may be trusted with a change that a restaurant owner can only propose for review.
Different rules or outcomes for different actors usually mean two workflows.

### Test Relationships With Scenarios

When the user describes how concepts relate, invent concrete scenarios that probe the boundaries.
"A customer cancels one line of a three-line order after it shipped. Is that a **Cancellation**, a **Return**, or neither?"
Edge cases expose a rule the user knows but has not said.

### Check Claims Against the Code

When the user states how the system behaves today, check the code that owns the concept.
Search for the term and for the words its glossary entry lists under _Avoid_, and read those sites.
Do not sweep the whole repository.
If the code disagrees, surface it: "The code cancels whole orders only, but you said one line can be cancelled. Which is right?"

### Write It Down When It Settles

When a term, a rule or a step is resolved, update its file right there, in the format its reference gives.
Do not save the updates for the end.
A conversation can stop at any moment, and what was not written is lost.

### Turn Every Gap Into a Question

When something cannot be resolved now, add it to `QUESTIONS.md` with its ID, who can answer it, and what it blocks.
Write the ID at the place it blocks: `decimal from 0.05 to ? (Q3)`.
Never fill the gap with a plausible value.
`tutan-v2:domain-implementation` treats a written value as a requirement and a question ID as a value it must not invent.

### Offer an ADR Only When It Earns One

Offer an ADR only when all three are true:

1. **Hard to reverse**: changing your mind later costs real time.
2. **Surprising without context**: a future reader will wonder why it was done this way.
3. **A real trade-off**: there were genuine alternatives, and one was picked for specific reasons.

If any of the three is missing, skip the ADR.
A record of every small choice buries the few that matter.

## From Requirements or a Document

When the user hands over requirements, a business description or interview notes, work through them in this order.
Each step feeds the next.

1. **Events.**
   List every business event the input states or implies, in the past tense: "Order placed", "Payment received".
   Include time-based triggers ("Month-end close") and observed ones ("Stock below threshold").
   Leave out technical events such as "Row inserted" or "Message queued".
   Follow each event back to what caused it and forward to what it triggers, as far as the input goes.
   Where the input stops, write a question instead of guessing what lies beyond.
2. **Commands.**
   For each event, name the request that causes it, in the imperative, after the user's intent: "Rename restaurant", not "Update restaurant".
   A command can be refused, and its event happens only when it succeeds.
   Some events have no command: they come from time or from an observation.
3. **Workflows.**
   Group each command with the steps and events it leads to, and write each workflow in `WORKFLOWS.md`.
   Write who runs it.
   Give every rule an ID and every refusal a rule.
   List every way the workflow can end under **Ends in**, including the ways that are neither a success nor a refusal, such as "accepted, checked later".
   Ask whether it can be finished in one sitting.
   If it cannot, each state it waits in is a lifecycle stage with its own name.
4. **Shared workflows.**
   When the same steps appear in several workflows with different wording, recipients or results, write them once as a shared workflow with its own outcomes.
   Each workflow that uses it says what each outcome means there.
5. **Terms.**
   Add every noun the workflows put in bold to `GLOSSARY.md`, with the words to avoid.
6. **Contexts.**
   Split into bounded contexts only on evidence, as a later section says.
7. **Questions.**
   Add every unknown, conflict and assumption to `QUESTIONS.md`.

Then show the user a short summary: the workflows found, the terms that were hardest to pin down, and the questions.
Ask the questions that block a workflow first.

## In an Existing Codebase

The code and its history show where the model is missing a word, or where the code is missing a concept the model has.
Look for these signals, and record each one with `file:line` or a link to the ticket or commit:

- **A word with no home.**
  The team uses a noun in tickets, pull requests, commit messages or the conversation, and neither the glossary nor the code has it.
  Ask the user whether it is a term.
- **A term with no type.**
  The glossary has a term, and a search of the code finds no type with its name.
  The concept is spread over primitives.
  Tell the user, and leave the fix to `tutan-v2:domain-implementation`.
- **An avoided word in the code.**
  A word listed under `_Avoid_` names a type, a function or a field.
  The code and the docs have drifted.
- **One process, copied.**
  The same steps appear in several places with small differences in wording, recipients or results.
  It is a candidate shared workflow.

One signal is a question for the user, not a conclusion.

## Split Bounded Contexts on Evidence

One context is the default.
Each extra context adds a boundary that the code must translate across, so split only when the input gives a reason:

- One word means two different things to two groups of people, such as an "order" to sales and to the warehouse.
- Different experts or teams own the concepts and the rules.
- One part changes at a different rate or for different reasons than another.
- One part must keep working when the other is down.

When you split, record the contexts and how they relate in `CONTEXT-MAP.md`.
The same word may then have an entry in two glossaries, with two meanings.
That is expected, and it is the reason the contexts exist.

## A Workflow Is Ready to Build

The docs never finish: they change with the domain.
A single workflow is ready for `tutan-v2:domain-implementation` when:

- [ ] Every term in bold in its entry has a glossary entry.
- [ ] Its trigger, input, dependencies, events and steps are written, and who runs it.
- [ ] Every refusal has a rule with an ID.
- [ ] **Ends in** lists every way it can end, including cancelling or giving up when the user can do either.
- [ ] Every outcome of each shared workflow it uses has a meaning in this workflow.
- [ ] Its data shapes state every constraint the user gave.
- [ ] No open question blocks it, or the user accepted the gap.

When the user asks to build a workflow that is not ready, say which items are missing, and ask whether to resolve them first or build with the gaps marked.
