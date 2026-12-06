# Rust

How each construct of `SKILL.md` looks in Rust.
The snippets form one module, in order, and compile together.
Rust has every construct natively: privacy, enums, exhaustive `match`, `Result` and `?`.

## Contents

- Construct Map
- Constrained Types
- Unions and Complete Matches
- Records and Stages
- Errors and Events
- Collecting Results
- Workflows and Dependencies
- Outcomes and Shared Workflows
- Tests
- What the Compiler Does Not Check

## Construct Map

| Notation | Rust |
|---|---|
| `type X = private String` | A tuple struct with a private field, `pub struct X(String);`, in its own module |
| `{ a: A, b: B }` | A struct |
| `A \| B` union | An `enum` |
| `match` | `match`, with no `_` arm on domain enums |
| `Option<T>`, `Result<T, E>` | The standard `Option` and `Result` |
| `NonEmptyList<T>` | A struct with a `first` and a `rest` |
| `Async<T>` | An `async fn`, or a returned `Future` |
| `let x = step()?` | `let x = step()?;` |
| `r.mapErr(f)` | `r.map_err(f)`, or a `From` conversion that `?` applies |
| A workflow factory | A function that takes the dependencies and returns `impl Fn` |
| A **Uses** block | A `match` on the shared workflow's outcome enum, with no `_` arm |

## Constrained Types

```rust
pub mod simple {
    /// A whole number from 1 to 1000 (WORKFLOWS.md, Place Order).
    #[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
    pub struct UnitQuantity(u32);

    impl UnitQuantity {
        pub fn create(raw: i64) -> Result<Self, String> {
            if (1..=1000).contains(&raw) {
                Ok(Self(raw as u32))
            } else {
                Err(format!("A unit quantity is a whole number from 1 to 1000, not {raw}."))
            }
        }
        pub fn value(self) -> u32 {
            self.0
        }
    }

    /// "W" then 4 digits.
    #[derive(Debug, Clone, PartialEq, Eq, Hash)]
    pub struct WidgetCode(String);

    impl WidgetCode {
        pub fn create(raw: &str) -> Result<Self, String> {
            let digits = raw.strip_prefix('W').unwrap_or("");
            if digits.len() == 4 && digits.chars().all(|c| c.is_ascii_digit()) {
                Ok(Self(raw.to_owned()))
            } else {
                Err(format!("'{raw}' is not a widget code."))
            }
        }
        pub fn value(&self) -> &str {
            &self.0
        }
    }

    /// "G" then 3 digits.
    #[derive(Debug, Clone, PartialEq, Eq, Hash)]
    pub struct GizmoCode(String);

    impl GizmoCode {
        pub fn create(raw: &str) -> Result<Self, String> {
            let digits = raw.strip_prefix('G').unwrap_or("");
            if digits.len() == 3 && digits.chars().all(|c| c.is_ascii_digit()) {
                Ok(Self(raw.to_owned()))
            } else {
                Err(format!("'{raw}' is not a gizmo code."))
            }
        }
        pub fn value(&self) -> &str {
            &self.0
        }
    }

    #[derive(Debug, Clone, PartialEq, Eq, Hash)]
    pub struct OrderId(String);

    impl OrderId {
        pub fn create(raw: &str) -> Result<Self, String> {
            if raw.trim().is_empty() {
                Err("An order ID is required.".to_owned())
            } else {
                Ok(Self(raw.to_owned()))
            }
        }
    }

    /// A price in cents.
    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    pub struct Price(u64);

    impl Price {
        pub fn from_cents(cents: u64) -> Self {
            Self(cents)
        }
        pub fn cents(self) -> u64 {
            self.0
        }
    }
}

use simple::{GizmoCode, OrderId, Price, UnitQuantity, WidgetCode};
```

- The field is private to the module `simple`, so code outside it can build a value only through `create`.
  Keep each constrained type in a module that holds nothing else that could build it.
- Derive `PartialEq` and `Eq` for value equality.
- Do not derive `Default` or `Deserialize` on a constrained type: both build a value without `create`.

## Unions and Complete Matches

```rust
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub enum ProductCode {
    Widget(WidgetCode),
    Gizmo(GizmoCode),
}

impl ProductCode {
    pub fn create(raw: &str) -> Result<Self, String> {
        match raw.chars().next() {
            Some('W') => WidgetCode::create(raw).map(ProductCode::Widget),
            Some('G') => GizmoCode::create(raw).map(ProductCode::Gizmo),
            _ => Err(format!("'{raw}' is not a product code.")),
        }
    }
    pub fn value(&self) -> &str {
        match self {
            ProductCode::Widget(code) => code.value(),
            ProductCode::Gizmo(code) => code.value(),
        }
    }
}
```

`match` on an enum fails to compile when a case is missing, as long as it has no `_` arm.
A `_` arm on a domain enum hides the next case someone adds.
The `_` in `create` is fine: it matches characters, not a domain enum.
Leave `#[non_exhaustive]` off domain enums, because it forces a `_` arm in other crates.

## Records and Stages

```rust
#[derive(Debug, Clone, PartialEq)]
pub struct NonEmptyList<T> {
    pub first: T,
    pub rest: Vec<T>,
}

impl<T> NonEmptyList<T> {
    pub fn from_vec(mut items: Vec<T>) -> Option<Self> {
        if items.is_empty() {
            None
        } else {
            let first = items.remove(0);
            Some(Self { first, rest: items })
        }
    }
    pub fn iter(&self) -> impl Iterator<Item = &T> {
        std::iter::once(&self.first).chain(self.rest.iter())
    }
}

// Raw: nothing in it is checked.
pub struct OrderLineForm {
    pub product_code: String,
    pub quantity: String,
}
pub struct OrderForm {
    pub order_id: String,
    pub lines: Vec<OrderLineForm>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ValidatedOrderLine {
    pub product_code: ProductCode,
    pub quantity: UnitQuantity,
}
#[derive(Debug, Clone, PartialEq)]
pub struct ValidatedOrder {
    pub order_id: OrderId,
    pub lines: NonEmptyList<ValidatedOrderLine>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct PricedOrderLine {
    pub line: ValidatedOrderLine,
    pub line_price: Price,
}
#[derive(Debug, Clone, PartialEq)]
pub struct PricedOrder {
    pub order_id: OrderId,
    pub lines: Vec<PricedOrderLine>,
    pub amount_to_bill: Price,
}
```

Public fields are fine on a record whose fields are all constrained types: any combination of valid parts is a valid whole.
Make a field private, with a constructor that returns `Result`, only when the record has a rule across its fields.

An entity compares by ID: implement `PartialEq` by hand, comparing the ID field only.

## Errors and Events

```rust
#[derive(Debug, Clone, PartialEq)]
pub enum PlaceOrderError {
    InvalidField { field: String, reason: String },
    UnknownProduct(ProductCode), // R1
    NoOrderLines,                // R3
    PriceListUnavailable,
}

#[derive(Debug, Clone, PartialEq)]
pub struct OrderPlaced {
    pub order: PricedOrder,
}

#[derive(Debug, Clone, PartialEq)]
pub enum PlaceOrderEvent {
    Placed(OrderPlaced),
}
```

When a step has its own error type, `impl From<StepError> for PlaceOrderError` lets `?` convert it, so the workflow needs no `map_err` at each call.

## Collecting Results

```rust
/// Ok with every value, or Err with every error: for forms, where the user fixes all fields at once.
pub fn collect_all<T, E>(results: impl IntoIterator<Item = Result<T, E>>) -> Result<Vec<T>, Vec<E>> {
    let (oks, errs): (Vec<_>, Vec<_>) = results.into_iter().partition(Result::is_ok);
    if errs.is_empty() {
        Ok(oks.into_iter().filter_map(Result::ok).collect())
    } else {
        Err(errs.into_iter().filter_map(Result::err).collect())
    }
}
```

`traverse` needs no helper: `items.iter().map(f).collect::<Result<Vec<_>, _>>()` returns every value or the first error.

## Workflows and Dependencies

```rust
fn invalid(field: String) -> impl Fn(String) -> PlaceOrderError {
    move |reason| PlaceOrderError::InvalidField { field: field.clone(), reason }
}

fn validate_line(
    check: &impl Fn(&ProductCode) -> bool,
    index: usize,
    form: &OrderLineForm,
) -> Result<ValidatedOrderLine, PlaceOrderError> {
    let field = format!("lines[{index}]");
    let product_code = ProductCode::create(&form.product_code).map_err(invalid(format!("{field}.productCode")))?;
    let raw_quantity: i64 = form.quantity.trim().parse().map_err(|_| "not a whole number".to_owned()).map_err(invalid(format!("{field}.quantity")))?;
    let quantity = UnitQuantity::create(raw_quantity).map_err(invalid(format!("{field}.quantity")))?;
    if !check(&product_code) {
        return Err(PlaceOrderError::UnknownProduct(product_code)); // R1
    }
    Ok(ValidatedOrderLine { product_code, quantity })
}

fn validate_order(
    check: &impl Fn(&ProductCode) -> bool,
    form: &OrderForm,
) -> Result<ValidatedOrder, PlaceOrderError> {
    let order_id = OrderId::create(&form.order_id).map_err(invalid("orderId".to_owned()))?;
    let lines = form
        .lines
        .iter()
        .enumerate()
        .map(|(index, line)| validate_line(check, index, line))
        .collect::<Result<Vec<_>, _>>()?;
    let lines = NonEmptyList::from_vec(lines).ok_or(PlaceOrderError::NoOrderLines)?; // R3
    Ok(ValidatedOrder { order_id, lines })
}

fn price_order(
    get_price: &impl Fn(&ProductCode) -> Result<Price, PlaceOrderError>,
    order: ValidatedOrder,
) -> Result<PricedOrder, PlaceOrderError> {
    let lines = order
        .lines
        .iter()
        .map(|line| {
            let price = get_price(&line.product_code)?; // read
            let cents = price.cents() * u64::from(line.quantity.value());
            Ok(PricedOrderLine { line: line.clone(), line_price: Price::from_cents(cents) })
        })
        .collect::<Result<Vec<_>, PlaceOrderError>>()?;
    let total = lines.iter().map(|l| l.line_price.cents()).sum(); // decide
    Ok(PricedOrder { order_id: order.order_id, lines, amount_to_bill: Price::from_cents(total) })
}

fn create_events(order: PricedOrder) -> Vec<PlaceOrderEvent> {
    vec![PlaceOrderEvent::Placed(OrderPlaced { order })]
}

pub fn place_order(
    check: impl Fn(&ProductCode) -> bool,
    get_price: impl Fn(&ProductCode) -> Result<Price, PlaceOrderError>,
) -> impl Fn(&OrderForm) -> Result<Vec<PlaceOrderEvent>, PlaceOrderError> {
    move |form| {
        let validated = validate_order(&check, form)?;
        let priced = price_order(&get_price, validated)?;
        Ok(create_events(priced))
    }
}
```

The composition root calls `place_order` once, with the real catalog and price list, and keeps the returned closure.

For async dependencies, define the dependencies as a trait with `async fn` methods and pass `&impl Catalog`, because closures that return futures are hard to name in signatures.
The workflow itself becomes an `async fn` that takes the trait and the input.

## Outcomes and Shared Workflows

A shared workflow returns its outcome enum.
Each caller maps every outcome with a `match` that has no `_` arm.

```rust
pub mod address {
    /// The address as the customer typed it, not blank.
    #[derive(Debug, Clone, PartialEq, Eq)]
    pub struct ShippingAddress(String);

    impl ShippingAddress {
        pub fn create(raw: &str) -> Result<Self, String> {
            if raw.trim().is_empty() {
                Err("An address is required.".to_owned())
            } else {
                Ok(Self(raw.to_owned()))
            }
        }
    }

    /// Proof that the address checking service found the address.
    #[derive(Debug, Clone, PartialEq, Eq)]
    pub struct CheckedAddress(String);

    impl CheckedAddress {
        /// Only the adapter of the address checking service, in this crate, calls this.
        pub(crate) fn found_by_service(address: &str) -> Self {
            Self(address.to_owned())
        }
    }
}

use address::{CheckedAddress, ShippingAddress};

#[derive(Debug, Clone, PartialEq)]
pub enum ConfirmAddressOutcome {
    Confirmed(CheckedAddress),
    Corrected(CheckedAddress),
    Unverified(ShippingAddress),
    Cancelled,
}

#[derive(Debug, Clone, PartialEq)]
pub enum ChangeShippingAddressError {
    AddressNotVerified, // R4
}

/// The Uses block of Change Shipping Address, as code.
pub fn address_change_for(
    outcome: ConfirmAddressOutcome,
) -> Result<Option<CheckedAddress>, ChangeShippingAddressError> {
    match outcome {
        ConfirmAddressOutcome::Confirmed(address) => Ok(Some(address)),
        ConfirmAddressOutcome::Corrected(address) => Ok(Some(address)),
        ConfirmAddressOutcome::Unverified(_) => Err(ChangeShippingAddressError::AddressNotVerified), // R4
        ConfirmAddressOutcome::Cancelled => Ok(None), // nothing changes
    }
}
```

`pub(crate)` keeps the proof type's constructor out of other crates.
Inside the crate, only the adapter of the address checking service may call it.

## Tests

```rust
#[cfg(test)]
mod tests {
    use super::*;

    fn form(lines: Vec<(&str, &str)>) -> OrderForm {
        OrderForm {
            order_id: "O-1".to_owned(),
            lines: lines
                .into_iter()
                .map(|(code, quantity)| OrderLineForm { product_code: code.to_owned(), quantity: quantity.to_owned() })
                .collect(),
        }
    }

    #[test]
    fn r1_unknown_product_refuses_the_order() {
        let workflow = place_order(|_| false, |_| Ok(Price::from_cents(1000)));
        let result = workflow(&form(vec![("W1234", "2")]));
        let code = ProductCode::create("W1234").unwrap();
        assert_eq!(result, Err(PlaceOrderError::UnknownProduct(code)));
    }

    #[test]
    fn r3_no_lines_refuses_the_order() {
        let workflow = place_order(|_| true, |_| Ok(Price::from_cents(1000)));
        assert_eq!(workflow(&form(vec![])), Err(PlaceOrderError::NoOrderLines));
    }

    #[test]
    fn unit_quantity_limits() {
        assert!(UnitQuantity::create(1).is_ok() && UnitQuantity::create(1000).is_ok());
        assert!(UnitQuantity::create(0).is_err() && UnitQuantity::create(1001).is_err());
    }

    #[test]
    fn change_shipping_address_maps_every_outcome() {
        let typed = ShippingAddress::create("1 Main St").unwrap();
        let checked = CheckedAddress::found_by_service("1 Main Street");
        assert_eq!(address_change_for(ConfirmAddressOutcome::Confirmed(checked.clone())), Ok(Some(checked)));
        assert_eq!(
            address_change_for(ConfirmAddressOutcome::Unverified(typed)),
            Err(ChangeShippingAddressError::AddressNotVerified)
        );
        assert_eq!(address_change_for(ConfirmAddressOutcome::Cancelled), Ok(None));
    }

    #[test]
    fn collect_all_reports_every_error() {
        let all = collect_all(vec![UnitQuantity::create(0), UnitQuantity::create(5), UnitQuantity::create(2000)]);
        assert_eq!(all.unwrap_err().len(), 2);
    }
}
```

## What the Compiler Does Not Check

- **Construction inside the defining module.**
  Any code in `simple` can build `UnitQuantity(0)`.
  Keep the module small.
- **Derived conversions.**
  `#[derive(Default)]`, `serde::Deserialize` and `From<String>` all build a value without `create`.
  Deserialize into the raw stage type, then call `create`.
- **Arithmetic overflow in release builds.**
  `price.cents() * quantity` wraps silently in a release build.
  Use `checked_mul` where the domain allows large values, and return its `None` as a refusal.
