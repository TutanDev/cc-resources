---
name: domain-implementation
description: "Implements a domain in code through the type system, in any typed language: constrained types with smart constructors, unions that make illegal states unrepresentable, one type per lifecycle stage, errors as values, every way a workflow ends as a named outcome, and workflows as pure functions with explicit dependencies. Reads GLOSSARY.md and WORKFLOWS.md when the project has them and names every type after them. Use when writing or refactoring domain types, entities, value objects or aggregates, implementing a business workflow, use case or command handler, or fixing a type that lets an impossible state through. Not for documenting the domain (tutan-v2:domain-discovery) or for DTOs and persistence."
---

# Domain Implementation

Encode the domain in types, so the compiler checks what the domain docs say.
The docs state what the domain is.
The types make it impossible for the code to say anything else.

## Why the Type System Carries the Domain

- **A type checks every value, a test checks a few.**
  A test proves that the examples it tried behave.
  A type proves that no value outside the rule can exist, in every code path, on every build.
- **An illegal state that cannot be built needs no check.**
  When a paid invoice without a payment date cannot be constructed, no function has to guard against it, and no future change can forget to.
- **Names from the glossary keep the code and the conversation in step.**
  A domain expert can read a signature such as `PlaceOrder: fn(OrderForm) -> Result<List<PlaceOrderEvent>, PlaceOrderError>`.
  When the talk and the code drift apart, a type name stops matching a glossary term, and the drift becomes visible.
- **Effects in signatures tell the caller what can happen.**
  A function that returns `Result` can fail, and one that returns `Async` waits on something.
  Nothing is hidden in an exception the signature does not mention.

The price is more types and a conversion at every edge.
Pay it in the domain core.
Code at the edges, such as UI, serialization, engine callbacks and framework glue, keeps the platform's own types and converts at the boundary.

### Push Every Fact Up

| A fact lives in | Checked by |
|---|---|
| A type | The compiler, on every build |
| A `create` function or a test | Only the cases someone wrote |
| A doc or a comment | Nothing |
| Someone's memory | Nothing |

If you know a fact, the types should know it.
Put each fact as high as it fits: in a type, otherwise in `create`, otherwise in a test that cites its rule ID.
`GLOSSARY.md` and `WORKFLOWS.md` are where people agree on the domain, not where it is enforced, so a fact that lives only there is unchecked.
A comment that states a rule, or a test that feeds in a shape the domain forbids, marks a fact that a type could hold.

## Notation

This skill writes code in a small typed notation.
Before you write real code, read the reference for the language you write in:

- [C#](references/languages/csharp.md)
- [F#](references/languages/fsharp.md)
- [TypeScript](references/languages/typescript.md)
- [Rust](references/languages/rust.md)
- [Python, Kotlin, Java and Go](references/languages/other-languages.md), in short

For another language, map the constructs below onto its nearest feature that the compiler checks.
Where it has none, use the closest encoding and say once, in a comment at the type, what the compiler no longer guarantees.
The project's own conventions win over the reference defaults: its `CLAUDE.md`, its architecture notes, its functional library and the domain code it already has.

```
type UnitQuantity = private Int                      // constrained: only create builds one
fn UnitQuantity.create(raw: Int) -> Result<UnitQuantity, String>
fn UnitQuantity.value(q: UnitQuantity) -> Int

type CustomerInfo = { name: PersonalName, email: EmailAddress }     // AND: a record

type OrderQuantity =                                 // OR: a union
    | Units(UnitQuantity)
    | Kilograms(KilogramQuantity)

type CheckProductExists = fn(ProductCode) -> Bool    // a function type
type PlaceOrder = fn(OrderForm) -> Async<Result<List<PlaceOrderEvent>, PlaceOrderError>>
```

| Construct | Meaning |
|---|---|
| `Int`, `Decimal`, `String`, `Bool`, `Date` | Primitives |
| `Option<T>` | `Some(value)` or `None` |
| `Result<T, E>` | `Ok(value)` or `Err(error)` |
| `List<T>`, `NonEmptyList<T>` | Zero or more, one or more |
| `Async<T>` | A value that arrives later |
| `let x = step(a)?` | If `step` returns `Err`, return that error from the enclosing function now. Otherwise `x` is the value. |
| `x.await` | Waits for an `Async` value |
| `r.map(f)`, `r.bind(f)` | Transform the `Ok` value, or chain a step that itself returns a `Result` |
| `o.okOr(e)` | Turns `None` into `Err(e)` and `Some(v)` into `Ok(v)` |
| `r.mapErr(f)` | Converts the error of `r`, so it fits the enclosing function's error type |
| `match v { Units(q) => ..., Kilograms(k) => ... }` | Handles every case. The compiler refuses a missing one. |
| `collectAll(r1, r2)` | `Ok((v1, v2))` when every result is `Ok`, otherwise `Err` with every error, not only the first |
| `traverse(items, f)` | Applies `f`, which returns a `Result`, to each item. Returns `Ok` with every value, or the first `Err`. |

## Start From the Domain Docs

Look for `GLOSSARY.md`, `WORKFLOWS.md`, `QUESTIONS.md` and `docs/adr/`, at the root or in the context folders that `CONTEXT-MAP.md` (or an older `GLOSSARY-MAP.md`) lists.
When they exist, they are the specification: read the glossary entries and the workflow entry that the task touches before you write a type.
When they do not exist, take the domain from the request and the code, and use the user's words for names.

When the code needs a term, a rule or a constraint that the docs do not have, or when the code and the docs disagree, ask the user.
Do not decide it in code.
Recording the answer in the docs is the job of `tutan-v2:domain-discovery`: load it beside this skill when the docs must change.

For a new domain or a change to core types, show the user the types before you implement them.
They are shorter than the English, they leave less room for two readings, and they are the specification to review.
For a small change that fits the existing types, go on without waiting.
When nobody can answer a question, as in an unattended run, pick an assumption, record it in `QUESTIONS.md` as `Assumed:`, and keep it inside one type, so that changing it later touches one place.

### Trace Every Type to the Docs

| In the domain docs | In the code |
|---|---|
| A glossary term | A type with the same name, in the language's casing: **Order Line** becomes `OrderLine` |
| A word under `_Avoid_` | Never an identifier |
| `A AND B` | A record |
| `A OR B` | A union |
| `at least one A` | `NonEmptyList<A>` |
| `optional A` | `Option<A>` |
| A constraint, such as `whole number from 1 to 1000` | A constrained type whose `create` enforces it, and nothing else does |
| A constraint with a question, `? (Q3)` | The known part only, and a comment that cites `Q3` |
| A lifecycle stage | Its own type, named as the docs name it |
| A workflow | A function type named after its command |
| **Run by** | The actor, a parameter that the trusted boundary supplies, when the rules or the records depend on who acts |
| An outcome under **Ends in** | A case of the workflow's outcome union, or of its error union for refusals |
| A shared workflow | A function that returns its own outcome union and decides nothing about what the outcomes mean |
| A **Uses** block | A `match` on the shared workflow's outcomes, with one arm per outcome and no catch-all |
| A step | A function from the step's input stage to its output stage |
| An entry under **Needs** | A function type, passed in as a dependency |
| An event under **Emits** | A record named in the past tense, and a case of the workflow's event union |
| A rule under **Refuses when** | A case of the workflow's error union that cites the rule ID, and a test that triggers it |
| A bounded context | A module, namespace, package or assembly |
| An ADR | A comment at the code that would look wrong without it: `// ADR-0007` |

A public domain type with no glossary term is a signal.
Either the glossary misses a term, and you ask, or the type is technical and belongs outside the domain module.
Technical stage names such as `Unvalidated` or `Checked` are the one exception: they mark how far a domain thing has been checked, and need no entry.

[references/worked-example.md](references/worked-example.md) follows one workflow through this table, from the glossary and its `WORKFLOWS.md` entry to a tested workflow.

## Find the Types Hiding in Existing Code

When the domain lives in primitives, flags and copied code, read [references/finding-hidden-types.md](references/finding-hidden-types.md) before you change it.
It lists the signals that point at a missing type, how to record the evidence, and how to move the code over one feature at a time without changing its behavior.

## Choose the Construct

Ask these questions about each concept, in order:

| Question | Construct |
|---|---|
| Is it a single value with rules, such as an ID, an email or a quantity? | A constrained type |
| Is it several values that always go together? | A record |
| Is it exactly one of several alternatives? | A union |
| Does it keep its identity while its data changes? | An entity: a record with an ID, equal by ID only |
| Is it defined by its values alone? | A value object: a record, equal by value |
| Must several entities change together to stay consistent? | An aggregate: one root entity that owns the others |
| Is it something that happens? | A workflow: a function type |

Then pick the type of each field, in this order, and stop at the first that fits:

1. A precise type that the language or the project already has, such as a date, a URI or a UUID type.
2. A union, when you can list every allowed value.
3. New types, when the value has parts or variants that matter to this domain.
4. A constrained type, when the value has a rule, or could be swapped with another value of the same primitive type.
5. The plain primitive, when none of these applies.

[references/choosing-types.md](references/choosing-types.md) explains each step, when to stop adding types, which rules types cannot hold, the functions that the module owning a type may have, and what to relax in performance-sensitive code.

## Techniques

### Constrained Types

Wrap every domain value that has a rule, or that could be swapped with another value of the same primitive type, and let `create` be the only way in:

```
type EmailAddress = private String
fn EmailAddress.create(raw: String) -> Result<EmailAddress, String> =
    if raw.isBlank() then Err("An email address is required.")
    else if not raw.contains("@") then Err("'" + raw + "' is not an email address.")
    else Ok(EmailAddress(raw))
fn EmailAddress.value(e: EmailAddress) -> String
```

- `create` returns a `Result` and never throws, because bad input is an expected outcome, not a defect.
- Construction outside `create` is impossible, or the guarantee is gone.
  Each language reference shows how its compiler enforces this, and where it cannot.
- A constraint comes from the docs or from the user.
  Never invent a length, a range or a pattern because it is usual.
  An invented limit refuses real data that the domain accepts.
- Normalize before you check only when the domain says so, such as trimming spaces from a code, and say why in a comment.
- If the language gives every type a default value without calling `create`, as C# structs do, make that default harmless or treat it as absent.
- Only the module that owns the type builds it: its parsers, generators, operations and constants.
  Keep every cast and every type guard to the type inside that module.

### Make Illegal States Unrepresentable

Look for fields whose valid combinations are fewer than their possible ones, and replace them with a union of the valid combinations.

```
// Before: isPaid = false with a paidDate is representable.
type Invoice = { id: InvoiceId, isPaid: Bool, paidDate: Option<Date> }

// After: each state holds exactly what it has.
type InvoiceState =
    | Unpaid
    | Paid(paidDate: Date)
    | Refunded(paidDate: Date, refundDate: Date)
```

- A `Bool` that decides which other fields mean something is a union in disguise.
- Two `Option` fields that are set together are one optional record.
- A list that must not be empty is `NonEmptyList<T>`.
- A value that a check has passed can carry the proof in its type: `type CheckedAddress = private Address`, built only by the function that checks it, is accepted where a checked address is required.
- A rule across many values, such as a unique name or one active booking per room, is not for a type.
  It belongs in the aggregate, the workflow or the store.

### One Type per Lifecycle Stage

When a thing passes through stages, give each stage its own type, and make each step a function from one stage to the next:

```
type OrderForm = { orderId: String, lines: List<OrderLineForm>, ... }       // raw: nothing checked
type ValidatedOrder = { orderId: OrderId, lines: NonEmptyList<ValidatedOrderLine>, ... }
type PricedOrder = { order: ValidatedOrder, amountToBill: BillingAmount }

type ValidateOrder = fn(OrderForm) -> Result<ValidatedOrder, PlaceOrderError>
type PriceOrder = fn(ValidatedOrder) -> Result<PricedOrder, PlaceOrderError>
```

The compiler then refuses to price an order that was never validated.
A single `Order` with a status field accepts it, and every function has to check.

When an entity moves between states over time, each state is a type, and each transition is a function that accepts only the state it leaves: `type PayInvoice = fn(UnpaidInvoice, Payment) -> PaidInvoice`.

### Entities, Value Objects and Aggregates

- A value object is equal to another when all its values are equal.
- An entity is equal to another when the IDs are equal, whatever its other fields hold.
- An aggregate changes only through its root.
  Its children are reachable only from the root.
  One aggregate changes in one transaction.
- An aggregate refers to another aggregate by ID, never by holding it.
  `customerId: CustomerId`, not `customer: Customer`.
- A change returns a new value.
  The old one stays valid for whoever holds it.

### Errors Are Values

Give each workflow one error union, in domain words:

| Failure | Where it goes |
|---|---|
| A refusal by a rule (`R1`) | One case per rule, citing its ID |
| Input that fails a constrained type | A case that names the field and the reason |
| A dependency that fails, such as a service that is down | One case per dependency, named after it, unless the workflow's **Ends in** makes that failure an outcome |
| A defect: a broken invariant, an unhandled case | Not a value. Throw or panic, because no caller can recover. |

- Error cases may carry primitives.
  They describe input that failed to become a domain type, so no domain type for it exists.
- Two refusals are two cases.
  Never fold "not found" and "blank" into one, because the caller and the tests must tell them apart.
- If the project's `Result` type has no typed error, keep the union in the domain anyway, and convert it once, at the edge, with a stable code per case.
  The language references show how.

### Name Every Way a Workflow Ends

When a workflow can succeed in more than one way, return a union of its outcomes inside the `Result`:

```
type PlaceOrderOutcome =
    | Placed(events: List<PlaceOrderEvent>)
    | PlacedAddressUnchecked(events: List<PlaceOrderEvent>)   // ADR-0004: the address service did not answer
    | NotPlaced                                               // the customer cancelled the address check
type PlaceOrder = fn(OrderForm) -> Async<Result<PlaceOrderOutcome, PlaceOrderError>>
```

- Refusals stay in the error union, so `?` still ends the workflow at the first one.
- Every other ending is a case of the outcome union, so each caller must decide what it means.
  An ending that only a log line or a `null` reports is one the caller can ignore without noticing.
- A workflow with one success outcome keeps returning its events.

### Shared Workflows Return Outcomes, Callers Give Them Meaning

A shared workflow records what happened and returns one of its outcomes.
It never emits the caller's events or sends the caller's commands, because each caller means something different by the same outcome:

```
type ConfirmAddressOutcome =
    | Confirmed(CheckedAddress)
    | Corrected(CheckedAddress)
    | Unverified(ShippingAddress)
    | Cancelled
type ConfirmAddress = fn(ShippingAddress) -> Async<ConfirmAddressOutcome>

// The Uses block of Change Shipping Address, as code.
fn addressChangeFor(outcome: ConfirmAddressOutcome) -> Result<Option<CheckedAddress>, ChangeShippingAddressError> =
    match outcome {
        Confirmed(address) => Ok(Some(address)),
        Corrected(address) => Ok(Some(address)),
        Unverified(_) => Err(AddressNotVerified),       // R4
        Cancelled => Ok(None),                           // nothing changes
    }
```

Map the outcomes with a `match` that has one arm per outcome and no catch-all, or with a record that has one field per outcome.
When the shared workflow gains an outcome, the build then fails at every caller, and the list under **Shared: used by** in `WORKFLOWS.md` names the same callers.

### Workflows Are Functions

Write the signature first, from the workflow entry.
Then build the workflow in a function that takes its dependencies and returns the workflow:

```
fn placeOrder(checkProductExists: CheckProductExists, getProductPrice: GetProductPrice) -> PlaceOrder =
    fn(form) ->
        let validated = validateOrder(checkProductExists, form)?
        let priced = priceOrder(getProductPrice, validated)?
        Ok(createEvents(priced))
```

- Dependencies are parameters, never globals or service locators, so a test can pass a stub function.
- Pass the one question a step asks, such as `CheckProductExists`, not the repository or service that can answer every question.
  The signature then says exactly what the step reads, and a test stubs one function.
  Never pass a capability "just in case": the whole database, the request, the app.
- The function that builds the workflow runs once, in the composition root: the one place that knows the real database, clock and services.
- Each step is small and does one stage change.
  The workflow composes the steps and does nothing else.
- One command per intent.
  "Rename restaurant" and "relocate restaurant" are two workflows even when they share a step.
  The shared code is a step function, never a merged command, so each intent keeps its own name, rules and tests.
- Every change to domain state goes through a workflow, including changes started by scheduled jobs, imports and admin tools.
  A write path around the workflows skips their rules.
- When a workflow needs a new kind of dependency, such as a new outside service, add its function type and its adapter in one change, and the workflow in the next.
  A new capability and a new feature in the same change double what can go wrong, and hide which one caused a failure.

### Parse the Raw Input First

A workflow's input arrives raw: a form, a request or a message with strings and nullable fields.
Its first step turns every ID and value into its constrained type, before any lookup or rule runs.

- A missing, blank or malformed field is refused as a case of the error union.
  It is never thrown, and never folded into another refusal such as "not found".
- Lookups, rules and later steps take the parsed values, never the raw input.
- Do this even when the code around the workflow keeps its IDs as plain strings.
  Define the constrained types the workflow needs beside it, and unwrap one with `value` only at the call to a dependency whose signature takes a string.

An inline guard such as `if raw.isBlank() then null else find(raw)` is not this step.
The raw string flows on, and no type records that it was checked.

When the rules or the records depend on who acts, the actor is a parameter of its own, which the trusted boundary supplies from the session or the message's authenticated sender: `fn(actor: Inspector, form: InspectionForm)`.
Never read the actor from the raw input, because a client can write anything there.
When two kinds of actor get different rules, give each its own type, or its own workflow when the outcomes differ too.

### Read First, Decide Pure, Write Last

When a workflow reads records to decide, such as an invoice, a stock level or today's date, it reads them all first, decides in a pure function, and writes after:

```
fn payInvoice(loadUnpaidInvoice: LoadUnpaidInvoice, today: GetToday, save: SaveInvoice) -> PayInvoice =
    fn(payment) ->
        let invoice = loadUnpaidInvoice(payment.invoiceId).await?   // read: a missing invoice refuses here
        let date = today().await                                    // read
        let paid = applyPayment(invoice, payment, date)?            // decide: pure, every rule in order
        save(paid).await?                                           // write
        Ok(paid)
```

- The decision takes what was read as plain parameters, and returns the outcome.
  It never calls a store, the clock or an ID generator, so a test needs no stubs for it.
- A lookup whose missing result is itself a refusal may refuse right after it.
  That is still reading.
- A read that needs an earlier read's result follows that read, still before the decision.
- A query that a step needs for its own check, such as `checkProductExists` in validation, stays a parameter of that step.
  What this rule forbids is a store or clock call between two rule checks.
- The decision returns what to change as a value: the new state, the events, or both.
  The shell writes that value.
  The write is then in one place, and what was decided can be tested, logged or audited before anything is written.

### Compose the Steps

- Sequence steps that can fail with `?`, so the first failure ends the workflow.
- Convert each step's error into the workflow's union with `mapErr` when the types differ.
- Use `collectAll` where the user must see every problem at once, such as the fields of a form.
  Use `?` everywhere else.
- Use `traverse` to apply a step to each item of a list.
- A check that returns `Bool` becomes a step when it refuses with a rule: `if not checkProductExists(code) then Err(UnknownProduct(code))`.
- A step that only causes a side effect, such as logging, takes its input and returns it unchanged, so it fits in the sequence.
  Keep such steps at the edges.

### Handle Every Case

Consume a union with a `match` that names every case, and no catch-all arm.
A catch-all arm hides the next case that someone adds.
If the language does not check that a `match` is complete, make the fallback arm report a defect, and give widely used unions a `match` function with one parameter per case: then adding a case breaks every caller at compile time.
In a language with no compile-time check at all, check when the module loads, or in a test that walks every workflow's outcomes and every **Uses** mapping.

### Test Through the Types

- Test each `create` at its limits: the minimum, the maximum, one step outside each, blank, and the default value where the language has one.
- Test each rule: one test per rule ID that triggers it and expects its error case.
- Test decisions as pure functions, with values and no stubs.
- Test a workflow with stub functions for its dependencies.
  No mocking library is needed when dependencies are function types.
- Do not test what the compiler refuses.
  Once a type rules out a shape, delete the tests and the runtime checks that reject it.

## Checklist

- [ ] Every public domain type and workflow traces to a glossary term or a workflow entry.
- [ ] No identifier uses a word the glossary lists under `_Avoid_`.
- [ ] Every value with a rule is a constrained type, and every constraint comes from the docs or the user.
- [ ] No comment states a rule that no type or `create` enforces, and no runtime check or test repeats what a type already says.
- [ ] No open question was answered in code: each one is cited where it applies.
- [ ] No `Bool` flag or set of `Option` fields can form a state the domain forbids.
- [ ] Each lifecycle stage has its own type, and each step accepts only the stage it needs.
- [ ] The first step parses the raw input into constrained types and refuses bad fields as values.
- [ ] The workflow reads first, decides in a pure function, and writes last.
- [ ] Every rule ID has an error case and a test, and every error case has a rule, a field or a dependency behind it.
- [ ] Every ending under **Ends in** is a case of the outcome union or the error union.
- [ ] Every use of a shared workflow handles each of its outcomes, with no catch-all.
- [ ] Each command is named after one intent.
- [ ] The actor comes from the trusted boundary, never from the input.
- [ ] Each dependency is the narrowest function its step needs.
- [ ] The decision returns the change as a value, and only the shell writes it.
- [ ] Every change to domain state goes through a workflow.
- [ ] Dependencies are parameters, and only the composition root knows the real ones.
- [ ] Every `match` on a union handles every case, with no catch-all arm.
