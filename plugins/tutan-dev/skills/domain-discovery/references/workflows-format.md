# WORKFLOWS.md Format

`WORKFLOWS.md` says what happens in the domain.
`tutan-dev:domain-implementation` reads one entry per workflow and turns it into a function signature, one type per data shape, one case per outcome, one error case per rule, and one test per rule.
Write it so that translation needs no guessing.

## Contents

- Structure
- Entry Rules
- Outcomes
- Shared Workflows
- Workflows That Span Sittings
- Data Shapes
- Lifecycle Stages
- Shapes Shared by Several Workflows

## Structure

```md
# Workflows: {Context Name}

## Place Order

Command: Place Order
Run by: a **Customer**.
Triggered by: the **Customer** submits an **Order Form**.
Input: **Order Form**
Needs:
- the product catalog: does a **Product Code** exist?
- the price list: the **Price** of a **Product Code**
Uses Confirm Address:
- Confirmed → continue with the **Checked Address**.
- Not found → nothing changes. Ends in "Address not found".
- Unverified → continue, and end in "Placed, address unchecked".
Emits:
- **Order Placed**, to Shipping
- **Billable Order Placed**, to Billing, when the **Amount To Bill** is above zero
- **Acknowledgment Sent**, when the acknowledgment went out
Refuses when:
- R1: an **Order Line** names a **Product Code** that is not in the catalog.
- R3: the **Order Form** has no **Order Line**.
Ends in:
- Placed: emits **Order Placed** and **Billable Order Placed**.
- Placed, address unchecked: the address service did not answer (ADR-0004). Emits **Order Placed**, and the address is checked later.
- Address not found: the address service found no such address. Gives its closest matches, so the **Customer** can pick one and place the order again. Emits nothing.
- Refused: R1 or R3. Emits nothing.
Side effects: an acknowledgment letter is sent to the **Customer**.
Non-functional: about 100 orders a day, with spikes before holidays. (Only what the user stated.)

### Steps

1. **Validate Order**: turns the **Order Form** into a **Validated Order**. Applies R1 and R3.
2. **Confirm Address**: the shared workflow below.
3. **Price Order**: turns the **Validated Order** into a **Priced Order** with the price list.
4. **Acknowledge Order**: sends the acknowledgment letter. A failed send does not refuse the order.
5. **Create Events**: builds the events from the **Priced Order**.

### Data

data Order Form =
    Customer Info
    AND Shipping Address
    AND Billing Address
    AND list of Order Line Form

data Order Quantity = Unit Quantity OR Kilogram Quantity
data Unit Quantity = whole number from 1 to 1000
data Kilogram Quantity = decimal from 0.05 to ? (Q3)
data Product Code = Widget Code OR Gizmo Code
data Widget Code = "W" then 4 digits
data Gizmo Code = "G" then 3 digits

data Validated Order =
    Customer Info
    AND Shipping Address
    AND Billing Address
    AND at least one Validated Order Line

data Priced Order = Validated Order AND Amount To Bill
```

## Entry Rules

- One `##` section per workflow, named after the intent of its command, without "workflow": "Rename Restaurant", not "Update Restaurant".
- One entry for every change the domain accepts, whoever starts it: a person, a scheduled job, an import or another system.
- A change to a program's own shell, such as its layout, its open tabs or its enabled mods, is not a change to the domain, and gets no entry.
  `tutan-dev:liquid-software` specifies those commands in `ARCHITECTURE.md`.
- Every noun in bold has a `GLOSSARY.md` entry.
  Add the entry or remove the bold.
- **Run by** names the actors who may start the workflow.
  When two actors get different rules or outcomes, write two workflows.
- **Refuses when** lists every way the command can fail as a business outcome, each with an ID: `R1`, `R2`.
  IDs are unique within the workflow and never reused, so code and tests that cite `R2` keep pointing at the same rule.
  A deleted rule leaves a gap in the numbers.
- Failures of the machinery, such as a timeout of the price list, are not rules.
  List them under **Ends in** only when the business decided what happens, as "Placed, address unchecked" does.
- **Needs** names every outside fact or service the workflow consults, as the question it asks.
  Name what is asked, not the technology that answers it.
- **Emits** names each event, who receives it, and any condition.
- **Steps** are the stages the domain distinguishes, each with what goes in and what comes out.
  Each step names the rules it applies.
- **Non-functional** holds only what the user stated: volume, latency, audit, cost of a failure.
  Leave the line out when nothing was stated.
- No code, no class names, no storage or transport: "sends **Order Placed** to Shipping", not "publishes to a topic".

## Outcomes

**Ends in** is the closed list of every way the workflow can end.
Each outcome answers "how did it end?" with a short name, and says what it emits.

- Include the endings that are neither a success nor a refusal: accepted pending review, accepted and checked later, waiting for the actor to choose, cancelled, given up, expired.
- When the workflow needs the actor's answer to go on, it ends in an outcome that asks, with what the actor must choose from.
  The answer arrives as the next command.
  A workflow never waits for a person in the middle of its steps.
- Include cancelling and giving up only where the actor can do them.
  A command that arrives whole cannot be abandoned halfway.
- Group all refusals under one outcome that lists their rule IDs.
- An outcome nobody has decided yet is a question: `- Expired: ? (Q9)`.

`tutan-dev:domain-implementation` makes each outcome a case that every caller must handle, so an outcome missing here is a case the code never handles.

## Shared Workflows

A shared workflow is a process that several workflows use, with different wording, recipients or results.
It records what happened and ends in one of its outcomes.
It never decides what an outcome means, because each workflow that uses it means something different.

```md
## Confirm Address

Shared: used by Place Order and Change Shipping Address.
Input: a **Shipping Address**, as typed.
Needs:
- the address checking service: does this address exist, and what are the closest matches?
Ends in:
- Confirmed: the service found the address. Gives a **Checked Address**.
- Not found: the service did not find the address. Gives its closest matches, each a **Checked Address**, or none.
- Unverified: the service did not answer. Gives the address as typed.
```

Each workflow that uses it maps every outcome, under a **Uses** block:

```md
## Change Shipping Address

Uses Confirm Address:
- Confirmed → change the address.
- Not found → nothing changes. Ends in "Address not found", with the matches.
- Unverified → refuse: R4.
```

- **Shared: used by** lists every workflow that uses it.
  When the shared workflow gains an outcome, each workflow in the list must say what the new outcome means.
- A **Uses** block maps every outcome, with no "otherwise" line.
  An unmapped outcome is a gap, and is written as a question.
- A shared workflow never waits for a person either.
  When the person must choose, as from the closest matches, it ends in an outcome that gives the choices, and each workflow that uses it ends in an outcome that asks.

## Workflows That Span Sittings

When the actor has to stop and come back, for example to find a document, the workflow waits in a state between its steps.

- Name each waiting state as the domain names it, such as "Registration Missing Opening Hours", and give it a glossary entry and a data shape.
  It is a lifecycle stage.
- Write how the workflow resumes from each waiting state, as a step.
- Write what happens to a state that is never resumed, if the user said.
  Otherwise, write it as a question.

## Data Shapes

Write shapes in the AND and OR notation, which a domain expert can read and `tutan-dev:domain-implementation` maps one to one onto types:

| Notation | Meaning | Becomes in code |
|---|---|---|
| `A AND B` | Both, always together | A record |
| `A OR B` | Exactly one of them | A union |
| `list of A` | Zero or more | A list |
| `at least one A` | One or more | A non-empty list |
| `optional A` | Present or absent, and both are valid | An option |
| `whole number from 1 to 1000` | A constraint | A constrained type |
| `? (Q3)` | A part nobody knows yet | Nothing invented: the code waits for the answer |

Rules:

- State every constraint the user gave: range, length, pattern, uniqueness.
- A constraint nobody gave stays out.
  If it matters, write `?` with a question ID.
- Write `optional` only when absence is a valid domain state, never for "not filled in yet".
  "Not filled in yet" is a different stage, with its own shape.
- Use glossary names for every shape, with spaces.
  The code changes only the casing.

## Lifecycle Stages

When a thing passes through stages that hold different data or obey different rules, write one shape per stage, as the example does with **Order Form**, **Validated Order** and **Priced Order**.
The step that moves a thing from one stage to the next is a step in **Steps**.
A single shape with a status flag hides which fields exist at which stage, and the code would inherit that.

## Shapes Shared by Several Workflows

Put a shape that several workflows use under a final `## Shared Data` section, and let each workflow refer to it by name.
Each shape is written once.
