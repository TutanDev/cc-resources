# Choosing the Type of Each Field

`SKILL.md` gives the order in which to pick a field's type.
This file covers how far to go, what types cannot hold, and who may build a type.

Parts of it adapt Filip Sodic's talk "Types Are Worth the Typing" (NDC Oslo 2026).

## Contents

- A Precise Type Is Not a Valid Value
- Encode This Domain, Not Every Domain
- What Types Cannot Hold
- The Module That Owns a Type
- Performance-Sensitive Code

## A Precise Type Is Not a Valid Value

- A platform type can still hold a value the domain refuses.
  A date parsed from garbage may be an invalid date rather than an error, depending on the language, and some date types can be changed after creation.
  Parse platform values at the edge like any other input, and never change one you were given.
- Some languages have no money type.
  Use whole minor units, such as cents, in a constrained type, or the decimal type the project already uses.
  Keep the currency in the type when more than one currency can occur.

## Encode This Domain, Not Every Domain

Add a type when it removes an illegal state or encodes a fact the code relies on, never for its own sake.

- Model only the structure this application uses.
  A system that only displays and dials phone numbers does not need area codes as a type.
- One value can pack several facts, as a blood type such as "AB+" packs an ABO group and an Rh factor.
  Split it into its facts only when the code uses them apart.
  A screen that displays blood types needs one union of eight values.
  A transfusion system that checks compatibility needs the two facts as separate types.
- Every constrained type costs a parse at each edge where its values enter.
  If nearly every field of a small module ended up constrained, walk each one through the order in `SKILL.md` again.
  Keep a primitive where mixing two values up is not a real risk.

## What Types Cannot Hold

- **A rule across many values**, such as a unique name, or one active booking per room.
  It belongs in the aggregate that owns the values, in the workflow, or in the store.
- **A rule too complex for the type system**, such as what makes an email address valid.
  It belongs in `create`, the next best place after a type.

## The Module That Owns a Type

The module that owns a constrained type is the only code that builds it.
It can hold four kinds of function:

| Kind | Example | Returns |
|---|---|---|
| A parser for untrusted input | `EmailAddress.create(raw)` | A `Result`: the value, or an error |
| A generator that can only produce valid values | `OrderId.generate()` | The value |
| An operation on valid values | `Cents.add(a, b)` | The value, re-wrapped by the module |
| A constructor for a constant written in code | `Cents.constant(4000)` | The value, and it throws on bad input, because a bad constant is a bug, not input |

- Every cast to the type, and every type guard that narrows to it, lives in this module.
  A type guard outside it can lie as easily as a cast.
- Data read back from a store, a file or another service goes through the parser.
  Treat it as input, even when your own code wrote it.

## Performance-Sensitive Code

In code that runs per frame or per message at high rates, keep the rules that cost nothing and relax the ones that allocate:

- Keep: constrained types as value types, stage types created once, and pure functions.
- Relax inside the loop: `Result` and `Option` over reference types, closures, and per-item records.
- Parse and validate once at the boundary, such as on load or when the configuration changes, and keep the parsed value.
- Relax a rule only after a measurement shows the cost, and say where in a comment that cites the measurement or an ADR.
