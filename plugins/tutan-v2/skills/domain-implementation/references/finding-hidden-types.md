# Finding the Types Hiding in Existing Code

Code that lacks a domain type still has the concept.
It is spread over primitives, flags, comments and copies, and each copy decides the same rules again.
This file lists the signals that point at a missing type, how to record the evidence, and how to move the code over without changing what it does.

The signals adapt the method of making things first-class from Christian Johansen's talk "The Patterns We Don't Name" (NDC Oslo 2026).

## Contents

- Signals
- Record the Evidence
- When One Instance Is Enough
- Propose Before a Large Change
- Move the Code Over One Feature at a Time

## Signals

| Signal in the code | Hidden construct | Example |
|---|---|---|
| The same check on a primitive in several places: a blank test, a pattern, a range | A constrained type | `IsNullOrWhiteSpace(email)` in four handlers becomes `EmailAddress` |
| A comment or a parameter name that states a rule or a format the type does not enforce | A precise type, a union or a constrained type, which then makes the comment unnecessary | `int qty // 1 to 1000` becomes `UnitQuantity` |
| Two parameters of the same primitive type that a caller could swap without a compile error | A constrained type for each | `Transfer(string from, string to)` becomes `Transfer(AccountId from, AccountId to)` |
| A runtime check that rejects a combination of fields | A union of the valid combinations | `if (isPaid && paidDate == null) throw` |
| Tests that feed in a shape the domain forbids, to prove it is rejected | A type that rules the shape out, after which the tests go | a test that an order without lines is refused inside pricing becomes `NonEmptyList` |
| A cast or a type guard outside the module that owns the type | Construction through the owning module only | `raw as OrderId` in a handler |
| The same group of values passed together through several signatures | A record | `street, city, postalCode` becomes `Address` |
| A `bool` parameter that switches what a function does | A union, or two functions | `Charge(order, isRefund)` becomes `Charge` and `Refund` |
| A `bool` or a status field that decides which other fields mean something | A union of states | `isPaid` with `paidDate` becomes `Unpaid \| Paid(paidDate)` |
| Nullable fields that are set only after some step has run | A lifecycle stage type | `price` is null until pricing, so `PricedOrder` holds it |
| `status == X` checks scattered through the code | Stage types, or a union of states with transitions as functions | `if (order.Status == Shipped)` in six files |
| An exception caught to decide a business outcome | An error case or an outcome case | `catch (NotFoundException)` becomes `UnknownProduct`, R1 |
| Functions with the same skeleton that differ only in a few values | One function, and one definition per instance as data | three import jobs that differ in a file name and a column map |
| The same multi-step process copied with small differences | A shared workflow with an outcome union | an address check written into three screens |
| A word the team uses in tickets, pull requests or commit messages that names no type | A missing type, and a question for the glossary | "the trip", with no `Trip` anywhere |
| A generic write such as `UpdateRestaurant` called from forms that each change one thing | One command per intent | `RenameRestaurant`, `RelocateRestaurant` |

A comment that explains why, or quotes the requirement a type enforces, is fine.
The signal is a comment that states a rule nothing checks.

A session whose only record of the design is new READMEs and doc comments is the same signal at a larger scale: the knowledge went where nothing checks it.

A word with no type is a question for the user, not a type to invent.
Load `tutan-v2:domain-discovery` to settle the term before you name the type.

## Record the Evidence

For each candidate, write down:

1. The concept, and its name: the glossary term if one exists, otherwise a proposal for the user.
2. Every instance, as `file:line`.
3. What every instance repeats.
4. What the instances vary.

The repeated part becomes the type's `create`, or the shared function.
The varying parts become fields, union cases, or the values of one definition per instance.

## When One Instance Is Enough

- A value with a rule gets its constrained type the first time it appears.
  One unchecked email address is already a bug that a type prevents.
- A flag that allows an illegal combination gets its union the first time it appears.
- A shared function, a shared workflow, or one definition per instance needs a few instances, and more on the way.
  Build it for the instances that exist, not for the ones you imagine.
  A shape guessed from one instance fits the second one badly.

## Propose Before a Large Change

When the change touches more than a few files, show the user a short proposal before you edit:

1. The concept and its name, with the evidence.
2. The new types, in the notation of `SKILL.md`.
3. What moves out of each instance into the type or the shared function.
4. The order of the move, starting with one instance.
5. The glossary terms or workflow entries the change needs, if the docs lack them.

## Move the Code Over One Feature at a Time

- New code uses the new type from its first line.
- Old code moves when a change touches it.
  The rest of the codebase can wait for its turn.
- Where old and new code meet, convert with `create` on the way in and `value` on the way out.
- Behaviour must not change during a move: the same inputs give the same outputs and the same refusals.
  Run the tests before and after each move.
  Where a feature has no tests, write one that pins its current behavior first.
- When the type guarantees a rule, delete the old checks of that rule.
  A defensive check left behind hides whether the type does its job.
