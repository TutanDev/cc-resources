# WORKFLOWS.md Format

`WORKFLOWS.md` says what happens in the domain.
`tutan:domain-implementation` reads one entry per workflow and turns it into a function signature, one type per data shape, one error case per rule, and one test per rule.
Write it so that translation needs no guessing.

## Contents

- Structure
- Entry Rules
- Data Shapes
- Lifecycle Stages
- Shapes Shared by Several Workflows

## Structure

```md
# Workflows: {Context Name}

## Place Order

Command: Place Order
Triggered by: a **Customer** submits an **Order Form**.
Input: **Order Form**
Needs:
- the product catalog: does a **Product Code** exist?
- the price list: the **Price** of a **Product Code**
- the address checking service: does a **Shipping Address** exist?
Emits:
- **Order Placed**, to Shipping
- **Billable Order Placed**, to Billing, when the **Amount To Bill** is above zero
- **Acknowledgment Sent**, when the acknowledgment went out
Refuses when:
- R1: an **Order Line** names a **Product Code** that is not in the catalog.
- R2: the **Shipping Address** does not exist.
- R3: the **Order Form** has no **Order Line**.
Side effects: an acknowledgment letter is emailed to the **Customer**.
Non-functional: about 100 orders a day, with spikes before holidays. (Only what the user stated.)

### Steps

1. **Validate Order**: turns the **Order Form** into a **Validated Order**. Applies R1, R2 and R3.
2. **Price Order**: turns the **Validated Order** into a **Priced Order** with the price list.
3. **Acknowledge Order**: emails the acknowledgment letter. A failed email does not refuse the order.
4. **Create Events**: builds the events from the **Priced Order**.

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

- One `##` section per workflow, named as the command names it, without "workflow".
- Every noun in bold has a `GLOSSARY.md` entry.
  Add the entry or remove the bold.
- **Refuses when** lists every way the command can fail as a business outcome, each with an ID: `R1`, `R2`.
  IDs are unique within the workflow and never reused, so code and tests that cite `R2` keep pointing at the same rule.
  A deleted rule leaves a gap in the numbers.
- Failures of the machinery, such as a timeout of the price list, are not rules.
  List them only when the business decided what happens, for example "if the address service is down, accept the order and check later".
- **Needs** names every outside fact or service the workflow consults, as the question it asks.
  Name what is asked, not the technology that answers it.
- **Emits** names each event, who receives it, and any condition.
- **Steps** are the stages the domain distinguishes, each with what goes in and what comes out.
  Each step names the rules it applies.
- **Non-functional** holds only what the user stated: volume, latency, audit, cost of a failure.
  Leave the line out when nothing was stated.
- No code, no class names, no storage or transport: "sends **Order Placed** to Shipping", not "publishes to a topic".

## Data Shapes

Write shapes in the AND and OR notation, which a domain expert can read and `tutan:domain-implementation` maps one to one onto types:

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
