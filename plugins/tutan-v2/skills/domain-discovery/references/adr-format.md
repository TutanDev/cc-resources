# ADR Format

ADRs live in `docs/adr/`, or in a context's own `docs/adr/` when the decision concerns one context only.
They are numbered in sequence: `0001-slug.md`, `0002-slug.md`.
To number a new one, find the highest number in the folder and add one.
Create the folder with the first ADR.

## Contents

- Template
- When to Offer an ADR
- What Qualifies
- When a Decision Changes

## Template

```md
# {Short title of the decision}

{One to three sentences: the context, what was decided, and why.}
```

That is enough.
An ADR records that a decision was made and why, not a form with every section filled.

Add these sections only when they carry something:

- **Considered Options**: when the rejected alternatives are worth remembering.
- **Consequences**: when a downstream effect is not obvious.

## When to Offer an ADR

All three must be true:

1. **Hard to reverse**: changing your mind later costs real time.
2. **Surprising without context**: a reader of the code will wonder why it was done this way.
3. **A real trade-off**: there were genuine alternatives, and one was picked for specific reasons.

An easy-to-reverse decision needs no record, because you will just reverse it.
An unsurprising one raises no question.
A decision with no real alternative has nothing to record beyond "we did the obvious thing".

## What Qualifies

- **The shape of the system**: "The write model is event-sourced and the read model is projected into Postgres."
- **How contexts talk**: "Ordering and Billing exchange domain events, never synchronous calls."
- **Technology with lock-in**: the database, the message bus, the identity provider.
  Not every library: only the ones that take months to replace.
- **Boundaries and scope**: "Other contexts hold a customer's ID only, never the customer's data."
  A recorded no is as useful as a yes.
- **Deliberate departures from the obvious path**: "Plain SQL instead of an ORM, because of X."
  These stop the next engineer from fixing something that was deliberate.
- **Constraints the code cannot show**: "Responses under 200 ms, because of the partner contract."
- **Rejected alternatives whose rejection is not obvious**: otherwise someone proposes them again in six months.
- **Deliberate gaps in the type model**: "Quantities are plain integers in the import path, because the legacy feed sends values the domain refuses, and we keep them for audit."

## When a Decision Changes

The code says what the system does and stays the authority for it.
An ADR adds why.

When the code moves away from a decision:

1. Write a new ADR for the new decision, and list the old approach under its **Considered Options**: "we did this, and dropped it, because ...".
2. Add one line under the old ADR's title: `Superseded by ADR-0009.`
   Keep the file.
   Code comments point at ADR numbers, and a deleted ADR leaves those pointers dead.
3. Update the code comments that pointed at the old ADR.
