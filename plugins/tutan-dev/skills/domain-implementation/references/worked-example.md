# Worked Example: Place Order

This example follows one workflow from the domain docs to tested code, in the pseudocode of `SKILL.md`.
It comes from the order-taking domain of *Domain Modeling Made Functional*.

## Contents

- The Docs
- Simple Types
- Stages
- Errors and Events
- Steps
- The Workflow
- The Composition Root
- Tests
- The Trace

## The Docs

`GLOSSARY.md`, in part:

```md
**Order Form**: What a **Customer** submits to place an **Order**, before anything in it is checked.
**Order Line**: One product and its quantity within an **Order**.
_Avoid_: Item, row
**Product Code**: The code that identifies a product: a **Widget Code** or a **Gizmo Code**.
**Priced Order**: An **Order** whose lines have prices and whose **Amount To Bill** is known.
**Order Placed**: The event that an **Order** was accepted and priced.
```

`WORKFLOWS.md`, in part:

```md
## Place Order

Command: Place Order
Run by: a **Customer**.
Input: **Order Form**
Needs:
- the product catalog: does a **Product Code** exist?
- the price list: the **Price** of a **Product Code**
Emits:
- **Order Placed**, to Shipping
Refuses when:
- R1: an **Order Line** names a **Product Code** that is not in the catalog.
- R3: the **Order Form** has no **Order Line**.
Ends in:
- Placed: emits **Order Placed**.
- Refused: R1 or R3.

### Steps

1. **Validate Order**: turns the **Order Form** into a **Validated Order**. Applies R1 and R3.
2. **Price Order**: turns the **Validated Order** into a **Priced Order** with the price list.
3. **Create Events**: builds the events from the **Priced Order**.

### Data

data Order Line Form = product code as text AND quantity as text
data Product Code = Widget Code OR Gizmo Code
data Widget Code = "W" then 4 digits
data Gizmo Code = "G" then 3 digits
data Unit Quantity = whole number from 1 to 1000
data Validated Order = Order Id AND at least one Validated Order Line
data Priced Order = Order Id AND at least one Priced Order Line AND Amount To Bill
```

`QUESTIONS.md` holds `Q3`: the largest **Kilogram Quantity**.
This example keeps to unit quantities, so `Q3` blocks nothing here.

The entry is a smaller version of the one in the `WORKFLOWS.md` format, without the address check.
It has one success outcome, so the workflow returns its events and needs no outcome union.
No rule depends on which **Customer** places the order, so the workflow takes no actor parameter.

## Simple Types

Each constraint in the data shapes becomes one constrained type.
The constraint lives in `create` and nowhere else.

```
type WidgetCode = private String                // "W" then 4 digits
fn WidgetCode.create(raw: String) -> Result<WidgetCode, String> =
    if raw.matches("^W[0-9]{4}$") then Ok(WidgetCode(raw))
    else Err("'" + raw + "' is not a widget code.")

type GizmoCode = private String                 // "G" then 3 digits
fn GizmoCode.create(raw: String) -> Result<GizmoCode, String>

type ProductCode =                              // Widget Code OR Gizmo Code
    | Widget(WidgetCode)
    | Gizmo(GizmoCode)
fn ProductCode.create(raw: String) -> Result<ProductCode, String> =
    if raw.startsWith("W") then WidgetCode.create(raw).map(Widget)
    else if raw.startsWith("G") then GizmoCode.create(raw).map(Gizmo)
    else Err("'" + raw + "' is not a product code.")

type UnitQuantity = private Int                 // whole number from 1 to 1000
fn UnitQuantity.create(raw: Int) -> Result<UnitQuantity, String>

type OrderId = private String                   // constraint from Order Id's data shape
type Price = private Decimal
type AmountToBill = private Decimal
```

## Stages

One type per stage, named as the docs name them.
`OrderForm` is raw: its fields are strings, because nothing in it has been checked.

```
type OrderLineForm = { productCode: String, quantity: String }
type OrderForm = { orderId: String, lines: List<OrderLineForm> }

type ValidatedOrderLine = { productCode: ProductCode, quantity: UnitQuantity }
type ValidatedOrder = { orderId: OrderId, lines: NonEmptyList<ValidatedOrderLine> }

type PricedOrderLine = { line: ValidatedOrderLine, linePrice: Price }
type PricedOrder = { orderId: OrderId, lines: NonEmptyList<PricedOrderLine>, amountToBill: AmountToBill }
```

## Errors and Events

```
type PlaceOrderError =
    | InvalidField(field: String, reason: String)   // the form failed a constrained type
    | UnknownProduct(code: ProductCode)             // R1
    | NoOrderLines                                  // R3
    | PriceListUnavailable                          // the price list failed

type OrderPlaced = { order: PricedOrder }           // past tense: it happened
type PlaceOrderEvent =
    | Placed(OrderPlaced)

type CheckProductExists = fn(ProductCode) -> Bool
type GetProductPrice = fn(ProductCode) -> Async<Result<Price, PlaceOrderError>>
type PlaceOrder = fn(OrderForm) -> Async<Result<List<PlaceOrderEvent>, PlaceOrderError>>
```

## Steps

Validation parses first: every raw field becomes its constrained type before R1 runs.
Each field error names the field, so the user can fix the form.

```
fn validateLine(check: CheckProductExists, index: Int, form: OrderLineForm) -> Result<ValidatedOrderLine, PlaceOrderError> =
    let field = "lines[" + index + "]"
    let code = ProductCode.create(form.productCode).mapErr(fn(r) -> InvalidField(field + ".productCode", r))?
    let quantity = parseInt(form.quantity).bind(UnitQuantity.create).mapErr(fn(r) -> InvalidField(field + ".quantity", r))?
    if not check(code) then Err(UnknownProduct(code))                                         // R1
    else Ok({ productCode: code, quantity: quantity })

fn validateOrder(check: CheckProductExists, form: OrderForm) -> Result<ValidatedOrder, PlaceOrderError> =
    let orderId = OrderId.create(form.orderId).mapErr(fn(r) -> InvalidField("orderId", r))?
    let lines = traverse(form.lines.indexed(), fn((i, l)) -> validateLine(check, i, l))?
    let nonEmpty = NonEmptyList.from(lines).okOr(NoOrderLines)?                             // R3
    Ok({ orderId: orderId, lines: nonEmpty })

fn priceOrder(getPrice: GetProductPrice, order: ValidatedOrder) -> Async<Result<PricedOrder, PlaceOrderError>> =
    let prices = traverse(order.lines, fn(l) -> getPrice(l.productCode)).await?             // read
    let priced = order.lines.zip(prices).map(fn((l, p)) -> { line: l, linePrice: p.times(l.quantity) })
    Ok({ orderId: order.orderId, lines: priced, amountToBill: AmountToBill.sum(priced) })  // decide

fn createEvents(order: PricedOrder) -> List<PlaceOrderEvent> =
    [Placed({ order: order })]
```

## The Workflow

The workflow composes the steps and does nothing else.

```
fn placeOrder(check: CheckProductExists, getPrice: GetProductPrice) -> PlaceOrder =
    fn(form) ->
        let validated = validateOrder(check, form)?
        let priced = priceOrder(getPrice, validated).await?
        Ok(createEvents(priced))
```

## The Composition Root

The only code that knows the real catalog and price list.
`catalogAccess` and `priceListAccess` are resource access modules, which `tutan-dev:resource-access` builds.
Their verbs return their own errors, because other workflows share them, so the composition root wraps each error into this workflow's error union.

```
let placeOrderHandler = placeOrder(
    catalogAccess.contains,                                                        // CheckProductExists
    fn(code) -> priceListAccess.priceOf(code).mapErr(fn(_) -> PriceListUnavailable))   // GetProductPrice
```

## Tests

One test per rule, and the limits of each constrained type:

```
test "R1: a line with a product code missing from the catalog refuses the order" =
    let result = placeOrder(fn(_) -> false, fn(_) -> Ok(price(10))) (formWithLine("W1234", "2")).await
    assert result == Err(UnknownProduct(Widget(WidgetCode("W1234"))))

test "R3: a form without lines refuses the order" =
    let result = placeOrder(fn(_) -> true, fn(_) -> Ok(price(10))) (formWithLines([])).await
    assert result == Err(NoOrderLines)

test "Unit Quantity accepts 1 and 1000 and refuses 0 and 1001" =
    assert UnitQuantity.create(1).isOk and UnitQuantity.create(1000).isOk
    assert UnitQuantity.create(0).isErr and UnitQuantity.create(1001).isErr
```

The stubs are plain functions, because the dependencies are function types.

## The Trace

| Docs | Code |
|---|---|
| **Order Form** | `OrderForm` |
| **Order Line**, stage by stage | `OrderLineForm`, `ValidatedOrderLine`, `PricedOrderLine` |
| **Product Code** = Widget Code OR Gizmo Code | union `ProductCode` |
| Unit Quantity = whole number from 1 to 1000 | `UnitQuantity.create` |
| at least one Validated Order Line | `NonEmptyList<ValidatedOrderLine>` |
| Needs: the product catalog | `CheckProductExists` |
| Needs: the price list | `GetProductPrice`, and `PriceListUnavailable` when it fails |
| Emits: **Order Placed** | `OrderPlaced`, case `Placed` |
| Ends in: Placed | `Ok` with the events |
| Ends in: Refused | `Err` with a `PlaceOrderError` |
| Run by: a **Customer** | No parameter: no rule depends on who acts |
| R1 | `UnknownProduct`, and the R1 test |
| R3 | `NoOrderLines`, and the R3 test |
| Step 1, Validate Order | `validateOrder` |
| Step 2, Price Order | `priceOrder` |
| Step 3, Create Events | `createEvents` |
| Place Order | `PlaceOrder`, built by `placeOrder` |
