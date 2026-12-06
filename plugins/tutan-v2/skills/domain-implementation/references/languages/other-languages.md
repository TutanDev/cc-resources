# Python, Kotlin, Java and Go

Short maps for languages without a full reference.
Each one shows a constrained type and the Confirm Address outcomes of `SKILL.md`.
If the project already has a pattern for one of these, such as a result type, a value-object base class or a schema library, use it.

## Contents

- Python
- Kotlin
- Java
- Go

## Python

Checked with mypy or pyright.
The types guard nothing unless the type checker runs in CI: without it they are documentation.

| Construct | Python |
|---|---|
| Constrained type | `NewType("UnitQuantity", int)`, built only by its `create` function. `NewType` checks nothing at run time, so it is only as safe as that function. |
| Record | A frozen `@dataclass` |
| Union | Frozen dataclasses joined with `\|`, or `Literal[...]` and `Enum` for plain values |
| Complete match | `match` with a final `case _: assert_never(x)` |
| Errors as values | Return `Value \| Error`, with an error dataclass per case |

```python
from dataclasses import dataclass
from typing import NewType, assert_never

UnitQuantity = NewType("UnitQuantity", int)  # a whole number from 1 to 1000


@dataclass(frozen=True)
class InvalidField:
    field: str
    reason: str


def create_unit_quantity(raw: int) -> UnitQuantity | InvalidField:
    if 1 <= raw <= 1000:
        return UnitQuantity(raw)
    return InvalidField("quantity", f"A unit quantity is a whole number from 1 to 1000, not {raw}.")


CheckedAddress = NewType("CheckedAddress", str)  # built only by the address service's adapter


@dataclass(frozen=True)
class Confirmed:
    address: CheckedAddress


@dataclass(frozen=True)
class Corrected:
    address: CheckedAddress


@dataclass(frozen=True)
class Unverified:
    typed: str


@dataclass(frozen=True)
class Cancelled:
    pass


ConfirmAddressOutcome = Confirmed | Corrected | Unverified | Cancelled


@dataclass(frozen=True)
class AddressNotVerified:  # R4
    pass


def address_change_for(outcome: ConfirmAddressOutcome) -> CheckedAddress | None | AddressNotVerified:
    match outcome:
        case Confirmed(address) | Corrected(address):
            return address
        case Unverified():
            return AddressNotVerified()
        case Cancelled():
            return None  # nothing changes
        case _:
            assert_never(outcome)
```

## Kotlin

| Construct | Kotlin |
|---|---|
| Constrained type | `@JvmInline value class UnitQuantity private constructor(val value: Int)`, with `create` in its `companion object` |
| Record | A `data class` whose fields are domain types |
| Union | A `sealed interface` with `data class` and `data object` cases, or an `enum class` for plain values |
| Complete match | `when` over the sealed type, with no `else` branch |
| Errors as values | A sealed interface of error cases, returned beside the value, or the project's `Either`. Kotlin's own `Result` carries only a `Throwable`. |

A `data class` with a private constructor still exposes `copy()`, which skips `create`, unless `copy()` follows the constructor's visibility (`@ConsistentCopyVisibility`).
A `value class` has no `copy()`.

## Java

Java 21 or later, for sealed interfaces, records and pattern matching in `switch`.

| Construct | Java |
|---|---|
| Constrained type | A `final class` with a `private` constructor and a static `create`. A record cannot hide its constructor. |
| Record | A `record` whose components are domain types |
| Union | A `sealed interface` with `record` cases |
| Complete match | A `switch` expression over the sealed interface, with no `default` |
| Errors as values | A sealed `Result` interface with `Ok` and `Err` records, or the project's library |

```java
import java.util.Optional;

sealed interface Result<T, E> {
    record Ok<T, E>(T value) implements Result<T, E> {}
    record Err<T, E>(E error) implements Result<T, E> {}
}

/** A whole number from 1 to 1000. */
final class UnitQuantity {
    private final int value;

    private UnitQuantity(int value) {
        this.value = value;
    }

    static Result<UnitQuantity, String> create(int raw) {
        return raw >= 1 && raw <= 1000
            ? new Result.Ok<>(new UnitQuantity(raw))
            : new Result.Err<>("A unit quantity is a whole number from 1 to 1000, not " + raw + ".");
    }

    int value() {
        return value;
    }
}

/** Built only by the address service's adapter, in this package. */
record CheckedAddress(String value) {}

sealed interface ConfirmAddressOutcome {
    record Confirmed(CheckedAddress address) implements ConfirmAddressOutcome {}
    record Corrected(CheckedAddress address) implements ConfirmAddressOutcome {}
    record Unverified(String typed) implements ConfirmAddressOutcome {}
    record Cancelled() implements ConfirmAddressOutcome {}
}

enum ChangeShippingAddressError { ADDRESS_NOT_VERIFIED } // R4

final class ChangeShippingAddress {
    static Result<Optional<CheckedAddress>, ChangeShippingAddressError> addressChangeFor(ConfirmAddressOutcome outcome) {
        return switch (outcome) {
            case ConfirmAddressOutcome.Confirmed c -> new Result.Ok<>(Optional.of(c.address()));
            case ConfirmAddressOutcome.Corrected c -> new Result.Ok<>(Optional.of(c.address()));
            case ConfirmAddressOutcome.Unverified u -> new Result.Err<>(ChangeShippingAddressError.ADDRESS_NOT_VERIFIED);
            case ConfirmAddressOutcome.Cancelled c -> new Result.Ok<>(Optional.empty()); // nothing changes
        };
    }
}
```

`CheckedAddress` is a record, so any code in the package can build one.
Make it a final class with a package-private factory when the proof matters.

## Go

| Construct | Go |
|---|---|
| Constrained type | A struct with an unexported field, `type UnitQuantity struct{ v int }`, built by `NewUnitQuantity`. A defined type such as `type UnitQuantity int` is weaker: constants convert into it unchecked. |
| Record | A struct whose fields are domain types |
| Union | An interface with an unexported marker method, so only the package can add cases |
| Complete match | A type switch. The compiler does not check that it is complete: use a sum-type linter, such as go-check-sumtype, and make the default case panic. |
| Errors as values | `(Value, error)`, with one sentinel error or error type per case |

```go
package domain

import (
	"errors"
	"fmt"
)

// UnitQuantity is a whole number from 1 to 1000.
// Its zero value, UnitQuantity{}, holds 0 and is not a valid quantity.
type UnitQuantity struct{ v int }

func NewUnitQuantity(raw int) (UnitQuantity, error) {
	if raw < 1 || raw > 1000 {
		return UnitQuantity{}, fmt.Errorf("a unit quantity is a whole number from 1 to 1000, not %d", raw)
	}
	return UnitQuantity{v: raw}, nil
}

func (q UnitQuantity) Value() int { return q.v }

// CheckedAddress is built only by the address service's adapter, in this package.
type CheckedAddress struct{ v string }

type ConfirmAddressOutcome interface{ isConfirmAddressOutcome() }

type Confirmed struct{ Address CheckedAddress }
type Corrected struct{ Address CheckedAddress }
type Unverified struct{ Typed string }
type Cancelled struct{}

func (Confirmed) isConfirmAddressOutcome()  {}
func (Corrected) isConfirmAddressOutcome()  {}
func (Unverified) isConfirmAddressOutcome() {}
func (Cancelled) isConfirmAddressOutcome()  {}

var ErrAddressNotVerified = errors.New("the address could not be verified") // R4

// AddressChangeFor is the Uses block of Change Shipping Address. A nil address means nothing changes.
func AddressChangeFor(outcome ConfirmAddressOutcome) (*CheckedAddress, error) {
	switch o := outcome.(type) {
	case Confirmed:
		return &o.Address, nil
	case Corrected:
		return &o.Address, nil
	case Unverified:
		return nil, ErrAddressNotVerified
	case Cancelled:
		return nil, nil
	default:
		panic(fmt.Sprintf("unhandled outcome %T", o))
	}
}
```

Any package can write `domain.UnitQuantity{}`, which skips `NewUnitQuantity`.
Make the zero value mean "absent", or check `Value() != 0` where a quantity arrives from outside the package.
