# GLOSSARY.md Format

## Structure

```md
# {Context Name}

{One or two sentences: what this context is and why it exists.}

## Ordering

**Order**:
A **Customer**'s confirmed request to buy and receive one or more products.
_Avoid_: Purchase, transaction, cart

**Order Line**:
One product and its quantity within an **Order**.
_Avoid_: Item, row

**Order Form**:
What a **Customer** submits to place an **Order**, before anything in it is checked.
_Avoid_: Request, draft order

## Billing

**Invoice**:
A request for payment for an **Order**, sent to its **Customer** after delivery.
_Avoid_: Bill, payment request
```

## Rules

- **Be opinionated.**
  When several words name one concept, pick the best and list the others under `_Avoid_`.
  The `_Avoid_` words are what a search for the concept in code and conversation must also find.
- **Define what it is, not what it does.**
  One or two sentences.
  What happens to it belongs in `WORKFLOWS.md`, and its constraints belong in the workflow's data shapes.
- **Bold every other glossary term inside a definition**, and let the sentence say how the two relate.
- **Only terms of this context.**
  General programming concepts (timeout, retry, cache) stay out, even when the code uses them everywhere.
  Before adding a term, ask whether a domain expert would use it.
- **Name the stages the domain names.**
  When experts speak of a "placed order" and a "shipped order" as different things, each stage gets an entry.
  A stage that only the code needs, such as an unchecked form, does not.
- **Group terms under subheadings** when clusters form.
  A flat list is fine for a small context.
- **Change a term in one place.**
  When a term is renamed, rename it in `WORKFLOWS.md` too, and move the old name under `_Avoid_`.
  The code follows the glossary, so a rename here is a rename there: tell the user which types it affects.
