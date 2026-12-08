---
name: domain-implementation
description: "Implements a domain in code through the type system, in any typed language: constrained types with smart constructors, unions that make illegal states unrepresentable, one type per lifecycle stage, errors as values, every way a workflow ends as a named outcome, and workflows as pure functions with explicit dependencies. Reads GLOSSARY.md and WORKFLOWS.md when the project has them and names every type after them. Use when writing or refactoring domain types, entities, value objects or aggregates, implementing a business workflow, use case or command handler, or fixing a type that lets an impossible state through. Not for documenting the domain (tutan-dev:domain-discovery), for DTOs, persistence and outside services (tutan-dev:resource-access), or for UIs and other clients (tutan-dev:client-implementation)."
---

# Domain Implementation

Encode the domain in types, so the compiler checks what the domain docs say.

Put each fact as high as it fits: in a type, otherwise in `create`, otherwise in a test that cites its rule ID.
A fact that lives only in `GLOSSARY.md`, `WORKFLOWS.md`, a comment or someone's memory is checked by nothing.
A comment that states a rule, or a test that feeds in a shape the domain forbids, marks a fact that a type could hold.

Pay for the extra types in the domain core only.
Code at the edges, such as UI, serialization, engine callbacks and framework glue, keeps the platform's own types and converts at the boundary.
Those edges are clients, which `tutan-dev:client-implementation` builds, and resource access, which `tutan-dev:resource-access` builds.

The examples are Rust-like pseudocode, where `private` marks a type that only its `create` builds.
Write real code the way the project already does: its `CLAUDE.md`, its architecture notes, its functional library and its domain code win over the defaults here.
[Language Pitfalls](#language-pitfalls) lists where each compiler stops checking.

## Start From the Domain Docs

Look for `GLOSSARY.md`, `WORKFLOWS.md`, `QUESTIONS.md` and `docs/adr/`, at the root or in the context folders that `CONTEXT-MAP.md` (or an older `GLOSSARY-MAP.md`) lists.
When they exist, they are the specification: read the glossary entries and the workflow entry that the task touches before you write a type.
When they do not exist, take the domain from the request and the code, and use the user's words for names.
Read `ARCHITECTURE.md` too when it exists: it names the workflow module the workflow belongs in, and the decisions and resource access it may call.

When the code needs a term, a rule or a constraint that the docs do not have, or when the code and the docs disagree, ask the user instead of deciding it in code.
Recording the answer in the docs is the job of `tutan-dev:domain-discovery`: load it beside this skill when the docs must change.

For a new domain or a change to core types, show the user the types before you implement them.
They are shorter than the English, and they are the specification to review.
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

## Pick Each Field's Type

Take one field at a time, and stop at the first step that fits:

1. A precise type that the language or the project already has, such as a date, a URI or a UUID type.
2. A union, when you can list every allowed value.
3. New types, when the value has parts or variants that matter to this domain.
4. A constrained type, when the value has a rule, or could be swapped with another value of the same primitive type.
5. The plain primitive.

Add a type only when it removes an illegal state or encodes a fact the code relies on.
[references/choosing-types.md](references/choosing-types.md) covers when to stop adding types, the rules that types cannot hold, the functions that the module owning a type may have, and what to relax in performance-sensitive code.

## Constrained Types

- `create` returns a `Result`, and it is the only way to build the value.
- A constraint comes from the docs or from the user.
  Never invent a length, a range or a pattern because it is usual: an invented limit refuses real data that the domain accepts.
- Normalize before you check only when the domain says so, such as trimming spaces from a code, and cite the rule that says so in a comment.
- Only the module that owns the type builds it.
  Every cast and every type guard to the type stays inside that module.

## Make Illegal States Unrepresentable

Replace fields whose valid combinations are fewer than their possible ones with a union of the valid combinations.

- A `Bool` that decides which other fields mean something is a union in disguise: `Unpaid | Paid(paidDate) | Refunded(paidDate, refundDate)`, not `isPaid` beside an optional `paidDate`.
- Two `Option` fields that are set together are one optional record.
- A list that must not be empty is `NonEmptyList<T>`.
- A value that passed a check can carry the proof in its type: `CheckedAddress`, built only by the function that checks the address.

Give each lifecycle stage its own type, and make each step a function from one stage to the next: `fn(ValidatedOrder) -> Result<PricedOrder, PlaceOrderError>`.
The compiler then refuses to price an order that was never validated.
A single `Order` with a status field accepts it, and every function has to check.
A transition over time accepts only the state it leaves: `fn(UnpaidInvoice, Payment) -> PaidInvoice`.

## Errors Are Values

Give each workflow one error union, in domain words:

- One case per rule, which cites the rule ID: `UnknownProduct(code)  // R1`.
- One case for input that fails a constrained type, which names the field and the reason.
  It may carry primitives, because it describes input that never became a domain type.
- One case per dependency that can fail, named after it, unless the workflow's **Ends in** makes that failure an outcome.
- No case for a defect, such as a broken invariant: throw or panic, because no caller can recover.

Two refusals are two cases.
Never fold "not found" and "blank" into one, because the caller and the tests must tell them apart.

Collect every error only where the user must see every problem at once, such as the fields of a form.
Everywhere else, the first failure ends the workflow.

If the project's `Result` type has no typed error, keep the union in the domain anyway, and convert it once, at the edge, to a stable code per case.

## Name Every Way a Workflow Ends

When a workflow can succeed in more than one way, return a union of its outcomes inside the `Result`:

```
type PlaceOrderOutcome =
    | Placed(events: List<PlaceOrderEvent>)
    | PlacedAddressUnchecked(events: List<PlaceOrderEvent>)   // ADR-0004: the address service did not answer
    | AddressNotFound(matches: List<CheckedAddress>)          // nothing placed: the customer picks a match and sends the command again
type PlaceOrder = fn(OrderForm) -> Async<Result<PlaceOrderOutcome, PlaceOrderError>>
```

Refusals stay in the error union, so the first one still ends the workflow.
Every other ending is a case of the outcome union, so each caller must decide what it means.
When the workflow needs the person's answer to go on, it ends in an outcome that asks, such as `AddressNotFound` with the matches, and the answer arrives as the next command.
An ending that only a log line or a `null` reports is one the caller can ignore without noticing.
A workflow with one success outcome keeps returning its events.

## Shared Workflows Return Outcomes, Callers Give Them Meaning

A shared workflow records what happened and returns one of its outcomes.
It never emits the caller's events or sends the caller's commands, because each caller means something different by the same outcome:

```
type ConfirmAddressOutcome =
    | Confirmed(CheckedAddress)
    | NotFound(matches: List<CheckedAddress>)
    | Unverified(ShippingAddress)
type ConfirmAddress = fn(ShippingAddress) -> Async<ConfirmAddressOutcome>

// The Uses block of Change Shipping Address, as code.
type AddressChange = ChangeTo(CheckedAddress) | OfferMatches(List<CheckedAddress>)

fn addressChangeFor(outcome: ConfirmAddressOutcome) -> Result<AddressChange, ChangeShippingAddressError> =
    match outcome {
        Confirmed(address) => Ok(ChangeTo(address)),
        NotFound(matches) => Ok(OfferMatches(matches)),   // nothing changes: the customer picks a match and sends the command again
        Unverified(_) => Err(AddressNotVerified),          // R4
    }
```

A record with one field per outcome works as well as a `match`.
When the shared workflow gains an outcome, the build then fails at every caller: the same callers that **Shared: used by** lists in `WORKFLOWS.md`.

## Workflows Are Functions

Write the signature first, from the workflow entry.
Then build the workflow in a function that takes its dependencies and returns the workflow.
Call that function once, in the composition root: the one place that knows the real database, clock and services.
Each step makes one stage change, and the workflow only composes the steps.

- Pass the one question a step asks, such as `CheckProductExists`, not the repository or service that can answer every question.
  The signature then says exactly what the step reads, and a test stubs one function.
  Never pass a capability "just in case": the whole database, the request, the app.
- Give each intent its own command.
  "Rename restaurant" and "relocate restaurant" are two workflows even when they share a step.
  The shared code is a step function, never a merged command, so each intent keeps its own name, rules and tests.
- Send every change to domain state through a workflow, including changes started by scheduled jobs, imports and admin tools.
  A write path around the workflows skips their rules.
- When a workflow needs a new kind of dependency, such as a new outside service, add its function type and its adapter in one change, and the workflow in the next.
  A new capability and a new feature in the same change hide which one caused a failure.
  `tutan-dev:resource-access` builds the adapter.

## Parse the Raw Input First

A workflow's input arrives raw: a form, a request or a message with strings and nullable fields.
Its first step turns every ID and value into its constrained type, before any lookup or rule runs.

- A missing, blank or malformed field is refused as a case of the error union.
  It is never thrown, and never folded into another refusal such as "not found".
- Later steps take the parsed values, never the raw input.
- Do this even when the code around the workflow keeps its IDs as plain strings.
  Define the constrained types the workflow needs beside it, and unwrap one with `value` only at the call to a dependency that takes a string.

An inline guard such as `if raw.isBlank() then null else find(raw)` is not this step.
The raw string flows on, and no type records that it was checked.

When the rules or the records depend on who acts, the actor is a parameter of its own, which the trusted boundary supplies from the session or the message's authenticated sender: `fn(actor: Inspector, form: InspectionForm)`.
Never read the actor from the raw input, because a client can write anything there.
When two kinds of actor get different rules, give each its own type, or its own workflow when the outcomes differ too.

## Read First, Decide Pure, Write Last

When a workflow reads records to decide, such as an invoice, a stock level or today's date, it reads them all first, decides in a pure function, and writes after:

```
fn payInvoice(loadUnpaidInvoice: LoadUnpaidInvoice, today: GetToday, recordPayment: RecordPayment) -> PayInvoice =
    fn(payment) ->
        let found = loadUnpaidInvoice(payment.invoiceId).await?        // read: an option
        let invoice = found.okOr(UnknownInvoice(payment.invoiceId))?   // a missing invoice refuses here
        let date = today().await                                       // read
        let paid = applyPayment(invoice, payment, date)?               // decide: pure, every rule in order
        recordPayment(paid).await?                                     // write
        Ok(paid)
```

- The decision takes what was read as plain parameters, and returns what to change as a value: the new state, the events, or both.
  It never calls a store, the clock or an ID generator, so a test needs no stubs for it.
  The shell writes the value, in one place, after it could be tested, logged or audited.
- A lookup whose missing result is itself a refusal may refuse right after it.
  A read that needs an earlier read's result follows that read.
  Both are still reading.
- A query that a step needs for its own check, such as `checkProductExists` in validation, stays a parameter of that step.
  What this rule forbids is a store or clock call between two rule checks.

## Handle Every Case

Consume a union with a `match` that names every case, and no catch-all arm, because a catch-all hides the next case that someone adds.
Where the compiler does not check that a `match` is complete, make the fallback arm report a defect.
Give widely used unions a `match` function with one parameter per case, so that adding a case breaks every caller at compile time.
In a language with no compile-time check at all, check when the module loads, or in a test that walks every workflow's outcomes and every **Uses** mapping.

## Test Through the Types

- One test per rule ID, which triggers the rule and expects its error case.
- Each `create` at its limits: the minimum, the maximum, one step outside each, blank, and the default value where the language has one.
- Property-based tests, for the cases that example tests reach only by luck, with the project's library for them or a new one, such as FsCheck in .NET, fast-check in TypeScript or Hypothesis in Python:
  - `create` accepts exactly the raw inputs that keep its rule, and a type with a text form survives the round trip: `create(format(x))` returns `x`.
  - Each invariant that the docs state for a decision holds for generated domain values, such as a total that never goes below zero.

  Generate raw input, including values outside the rule, to test `create`, and generate domain values through `create` to test a decision.
  A property comes from the docs, like a constraint: never invent one.
  Keep each failing input that the library shrinks to as an example test.
- Decisions as pure functions, with values and no stubs.
  Workflows with stub functions for their dependencies, and no mocking library.
- No test for what the compiler refuses.
  Once a type rules out a shape, delete the tests and the runtime checks that reject it.

## Language Pitfalls

Use the encoding that the project already has.
Otherwise, use the default below, and guard the gaps that its compiler leaves open.
In every language, reflection and serializers skip private constructors: deserialize into the raw stage type, then call `create`.

- **C#.**
  A constrained type is a `sealed record` with a private constructor and get-only properties, or a `readonly struct` on a hot path when its default value is legal.
  Never use a positional record or an `init` property for one, because the public constructor and `with` skip `Create`.
  `default(T)` builds a struct without `Create`.
  A union is an abstract record with a private constructor and nested sealed records.
  It stays closed by convention only, because a record elsewhere can derive through the protected copy constructor.
  A `switch` over its cases is not checked for completeness, so give it a `Match` method with one parameter per case.
  Record equality compares collections by reference.
  Pass delegates as dependencies inside a module, and keep an interface between modules when the project's architecture says so.
  Records need C# 9, and the `IsExternalInit` shim on targets older than .NET 5.
- **F#.**
  A constrained type is a single-case union with a private case, `type X = private X of string`, and a module `X` with `create` and `value`.
  Treat warning FS0025, an incomplete match, as an error.
  Code in the same module can still build a private case, so keep each type and its module apart from other code.
- **TypeScript.**
  A constrained type is a brand keyed by `declare const brand: unique symbol`, built only by `create`.
  A brand of the form `T & { _brand: Name }` collapses to `never` when two brands stack.
  `as` and `any` skip every rule, so keep casts inside `create` and `any` out of the domain.
  A union is discriminated on `kind`, and its `switch` ends in a `default` that calls `assertNever`.
  Structural typing makes two record types with the same properties interchangeable, so brand every ID.
  `readonly` is shallow and holds at compile time only.
- **Rust.**
  A constrained type is a tuple struct with a private field, in its own small module, because any code in that module can build it.
  `#[derive(Default)]`, `serde::Deserialize` and `From` all build a value without `create`.
  A `match` on a domain enum has no `_` arm.
  Arithmetic wraps silently in a release build, so use `checked_mul` where the domain allows large values.
- **Kotlin.**
  A constrained type is a `@JvmInline value class` with a private constructor and `create` in its companion object.
  A `data class` with a private constructor still exposes `copy()`, unless it has `@ConsistentCopyVisibility`.
  Kotlin's `Result` carries only a `Throwable`, so return a sealed error interface or the project's `Either`.
  A `when` over a sealed interface has no `else` branch.
- **Java**, version 21 or later.
  A constrained type is a `final class` with a private constructor, because a record cannot hide its constructor.
  A union is a sealed interface of records, matched by a `switch` with no `default`.
- **Go.**
  A constrained type is a struct with an unexported field, built by a `NewX` function.
  Any package can still write the zero value `X{}`, so make the zero value mean "absent".
  A union is an interface with an unexported marker method.
  A type switch is not checked for completeness, so run a sum-type linter such as go-check-sumtype, and make the default case panic.
- **Python.**
  The types guard nothing unless mypy or pyright runs in CI.
  `NewType` checks nothing at run time, so it is only as safe as its `create` function.
  A union is frozen dataclasses joined with `|`, matched with a final `case _: assert_never(x)`.

For another language, map each construct onto its nearest feature that the compiler checks.
Where it has none, use the closest encoding, and say once, in a comment at the type, what the compiler no longer guarantees.
