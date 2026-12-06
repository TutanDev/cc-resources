# F#

How each construct of `SKILL.md` looks in F#.
F# has every construct natively, and *Domain Modeling Made Functional* is written in it.
The snippets form one file, in order, and compile together.

## Contents

- Construct Map
- Result and Its Builders
- Constrained Types
- Unions and Complete Matches
- Records and Stages
- Errors and Events
- Workflows and Dependencies
- Outcomes and Shared Workflows
- Tests
- What the Compiler Does Not Check

## Construct Map

| Notation | F# |
|---|---|
| `type X = private String` | A single-case union with a private case, `type X = private X of string`, and a module `X` with `create` and `value` |
| `{ a: A, b: B }` | A record |
| `A \| B` union | A discriminated union |
| `match` | `match`, with warning FS0025 treated as an error |
| `Option<T>`, `Result<T, E>` | The built-in `option` and `Result` |
| `NonEmptyList<T>` | A record with `First` and `Rest` |
| `Async<T>` | `Async<'T>`, or `Task<'T>` where the project uses tasks |
| `let x = step()?` | `let! x = step()` inside a `result { }` or `asyncResult { }` block |
| A workflow factory | A function whose first parameters are the dependencies, partially applied in the composition root |
| A **Uses** block | A `match` on the shared workflow's outcome union, with no `_` arm |

## Result and Its Builders

If the project uses FsToolkit.ErrorHandling, use its `result`, `asyncResult` and `validation` builders, and skip this section.
Otherwise, these lines give the `?` of the notation:

```fsharp
type ResultBuilder() =
    member _.Return(x) = Ok x
    member _.ReturnFrom(r: Result<_, _>) = r
    member _.Bind(r, f) = Result.bind f r

let result = ResultBuilder()

type AsyncResultBuilder() =
    member _.Return(x) = async { return Ok x }
    member _.ReturnFrom(r: Async<Result<_, _>>) = r
    member _.Bind(r: Async<Result<'a, 'e>>, f: 'a -> Async<Result<'b, 'e>>) : Async<Result<'b, 'e>> =
        async {
            match! r with
            | Ok a -> return! f a
            | Error e -> return Error e
        }
    member this.Bind(r: Result<'a, 'e>, f: 'a -> Async<Result<'b, 'e>>) : Async<Result<'b, 'e>> =
        this.Bind(async { return r }, f)

let asyncResult = AsyncResultBuilder()

module Result =
    /// Ok with every value, or the first Error.
    let traverse (f: 'a -> Result<'b, 'e>) (items: 'a list) : Result<'b list, 'e> =
        let folder item acc =
            match f item, acc with
            | Ok b, Ok bs -> Ok(b :: bs)
            | Error e, _ -> Error e
            | _, Error e -> Error e
        List.foldBack folder items (Ok [])

    /// Ok with every value, or Error with every error: for forms, where the user fixes all fields at once.
    let collectAll (results: Result<'a, 'e> list) : Result<'a list, 'e list> =
        match results |> List.choose (function Error e -> Some e | Ok _ -> None) with
        | [] -> Ok(results |> List.choose (function Ok a -> Some a | Error _ -> None))
        | errors -> Error errors

module Option =
    /// Some becomes Ok, None becomes the given Error.
    let toResult error =
        function
        | Some x -> Ok x
        | None -> Error error
```

## Constrained Types

```fsharp
/// A whole number from 1 to 1000 (WORKFLOWS.md, Place Order).
type UnitQuantity = private UnitQuantity of int

module UnitQuantity =
    let create raw =
        if raw >= 1 && raw <= 1000 then Ok(UnitQuantity raw)
        else Error $"A unit quantity is a whole number from 1 to 1000, not %d{raw}."
    let value (UnitQuantity q) = q

/// "W" then 4 digits.
type WidgetCode = private WidgetCode of string

module WidgetCode =
    let create (raw: string) =
        if System.Text.RegularExpressions.Regex.IsMatch(raw, @"^W\d{4}$") then Ok(WidgetCode raw)
        else Error $"'%s{raw}' is not a widget code."
    let value (WidgetCode c) = c

/// "G" then 3 digits.
type GizmoCode = private GizmoCode of string

module GizmoCode =
    let create (raw: string) =
        if System.Text.RegularExpressions.Regex.IsMatch(raw, @"^G\d{3}$") then Ok(GizmoCode raw)
        else Error $"'%s{raw}' is not a gizmo code."
    let value (GizmoCode c) = c

type OrderId = private OrderId of string

module OrderId =
    let create (raw: string) =
        if System.String.IsNullOrWhiteSpace raw then Error "An order ID is required." else Ok(OrderId raw)

/// A price, at least zero.
type Price = private Price of decimal

module Price =
    let create raw = if raw >= 0m then Ok(Price raw) else Error $"A price is at least zero, not %M{raw}."
    let value (Price p) = p
    let times (Price p) quantity = Price(p * decimal (UnitQuantity.value quantity))
    let sum prices = prices |> List.sumBy value |> Price
```

`private` hides the case from code outside the file's enclosing module or namespace.
Outside it, `create` is the only way in.

## Unions and Complete Matches

```fsharp
type ProductCode =
    | Widget of WidgetCode
    | Gizmo of GizmoCode

module ProductCode =
    let create (raw: string) =
        if raw.StartsWith "W" then WidgetCode.create raw |> Result.map Widget
        elif raw.StartsWith "G" then GizmoCode.create raw |> Result.map Gizmo
        else Error $"'%s{raw}' is not a product code."
    let value =
        function
        | Widget w -> WidgetCode.value w
        | Gizmo g -> GizmoCode.value g
```

An incomplete `match` is only warning FS0025 by default.
Make it an error in every project file, so a new case breaks the build:

```xml
<WarningsAsErrors>FS0025</WarningsAsErrors>
```

A `_` arm on a domain union hides the next case someone adds.

## Records and Stages

```fsharp
type NonEmptyList<'a> = { First: 'a; Rest: 'a list }

module NonEmptyList =
    let ofList =
        function
        | [] -> None
        | first :: rest -> Some { First = first; Rest = rest }
    let toList l = l.First :: l.Rest

// Raw: nothing in it is checked.
type OrderLineForm = { ProductCode: string; Quantity: string }
type OrderForm = { OrderId: string; Lines: OrderLineForm list }

type ValidatedOrderLine = { ProductCode: ProductCode; Quantity: UnitQuantity }
type ValidatedOrder = { OrderId: OrderId; Lines: NonEmptyList<ValidatedOrderLine> }

type PricedOrderLine = { Line: ValidatedOrderLine; LinePrice: Price }
type PricedOrder = { OrderId: OrderId; Lines: PricedOrderLine list; AmountToBill: Price }
```

Records have structural equality, which is right for value objects.
For an entity, add `[<CustomEquality; NoComparison>]` and override `Equals` and `GetHashCode` to use the ID only.

## Errors and Events

```fsharp
type PlaceOrderError =
    | InvalidField of field: string * reason: string
    | UnknownProduct of ProductCode // R1
    | NoOrderLines // R3
    | PriceListUnavailable

type OrderPlaced = { Order: PricedOrder }

type PlaceOrderEvent = Placed of OrderPlaced
```

## Workflows and Dependencies

```fsharp
type CheckProductExists = ProductCode -> bool
type GetProductPrice = ProductCode -> Async<Result<Price, PlaceOrderError>>
type PlaceOrder = OrderForm -> Async<Result<PlaceOrderEvent list, PlaceOrderError>>

let private invalid field reason = InvalidField(field, reason)

let private validateLine (check: CheckProductExists) index (form: OrderLineForm) =
    let field = $"lines[%d{index}]"
    result {
        let! code = ProductCode.create form.ProductCode |> Result.mapError (invalid $"{field}.productCode")
        let! raw =
            match System.Int32.TryParse form.Quantity with
            | true, n -> Ok n
            | false, _ -> Error(invalid $"{field}.quantity" "not a whole number")
        let! quantity = UnitQuantity.create raw |> Result.mapError (invalid $"{field}.quantity")
        if not (check code) then return! Error(UnknownProduct code) // R1
        else return { ProductCode = code; Quantity = quantity }
    }

let private validateOrder (check: CheckProductExists) (form: OrderForm) : Result<ValidatedOrder, PlaceOrderError> =
    result {
        let! orderId = OrderId.create form.OrderId |> Result.mapError (invalid "orderId")
        let! lines = form.Lines |> List.indexed |> Result.traverse (fun (i, l) -> validateLine check i l)
        let! nonEmpty = NonEmptyList.ofList lines |> Option.toResult NoOrderLines // R3
        return { OrderId = orderId; Lines = nonEmpty }
    }

let private priceOrder (getPrice: GetProductPrice) (order: ValidatedOrder) =
    let priceLine (line: ValidatedOrderLine) =
        asyncResult {
            let! price = getPrice line.ProductCode // read
            return { Line = line; LinePrice = Price.times price line.Quantity }
        }
    async {
        let! priced = order.Lines |> NonEmptyList.toList |> List.map priceLine |> Async.Sequential
        return
            priced
            |> List.ofArray
            |> Result.traverse id
            |> Result.map (fun lines ->
                { OrderId = order.OrderId
                  Lines = lines
                  AmountToBill = lines |> List.map (fun l -> l.LinePrice) |> Price.sum }) // decide
    }

let private createEvents (order: PricedOrder) = [ Placed { Order = order } ]

let placeOrder (check: CheckProductExists) (getPrice: GetProductPrice) : PlaceOrder =
    fun form ->
        asyncResult {
            let! validated = validateOrder check form
            let! priced = priceOrder getPrice validated
            return createEvents priced
        }
```

The composition root partially applies the real dependencies once: `let placeOrderHandler = placeOrder catalog.Contains priceList.PriceOf`.

## Outcomes and Shared Workflows

A shared workflow returns its outcome union.
Each caller maps every outcome with a `match` that has no `_` arm.

```fsharp
/// The address as the customer typed it, not blank.
type ShippingAddress = private ShippingAddress of string

module ShippingAddress =
    let create (raw: string) =
        if System.String.IsNullOrWhiteSpace raw then Error "An address is required." else Ok(ShippingAddress raw)

/// Proof that the address checking service found the address.
type CheckedAddress = private CheckedAddress of string

module CheckedAddress =
    /// Only the adapter of the address checking service, in this assembly, calls this.
    let internal foundByService (address: string) = CheckedAddress address

type ConfirmAddressOutcome =
    | Confirmed of CheckedAddress
    | Corrected of CheckedAddress
    | Unverified of ShippingAddress
    | Cancelled

type ConfirmAddress = ShippingAddress -> Async<ConfirmAddressOutcome>

type ChangeShippingAddressError = AddressNotVerified // R4

/// The Uses block of Change Shipping Address, as code.
let addressChangeFor outcome : Result<CheckedAddress option, ChangeShippingAddressError> =
    match outcome with
    | Confirmed address -> Ok(Some address)
    | Corrected address -> Ok(Some address)
    | Unverified _ -> Error AddressNotVerified // R4
    | Cancelled -> Ok None // nothing changes
```

## Tests

Write these with the project's test framework.
The stubs are plain functions.

```fsharp
module PlaceOrderTests =
    let private anyPrice: GetProductPrice =
        fun _ -> async { return Price.create 10m |> Result.mapError (fun _ -> PriceListUnavailable) }

    let private form lines =
        { OrderForm.OrderId = "O-1"
          Lines = lines |> List.map (fun (c, q) -> { OrderLineForm.ProductCode = c; Quantity = q }) }

    let run () =
        let unknown = placeOrder (fun _ -> false) anyPrice (form [ "W1234", "2" ]) |> Async.RunSynchronously
        match unknown with
        | Error(UnknownProduct _) -> ()
        | other -> failwith $"R1: expected UnknownProduct, got %A{other}"

        let empty = placeOrder (fun _ -> true) anyPrice (form []) |> Async.RunSynchronously
        if empty <> Error NoOrderLines then failwith $"R3: expected NoOrderLines, got %A{empty}"

        let isOk = function Ok _ -> true | Error _ -> false
        if not (isOk (UnitQuantity.create 1) && isOk (UnitQuantity.create 1000)) then failwith "1 and 1000 are unit quantities"
        if isOk (UnitQuantity.create 0) || isOk (UnitQuantity.create 1001) then failwith "0 and 1001 are not"

        match ShippingAddress.create "1 Main St" with
        | Ok typed ->
            if addressChangeFor (Unverified typed) <> Error AddressNotVerified then failwith "R4: an unverified address refuses"
        | Error e -> failwith e
        if addressChangeFor Cancelled <> Ok None then failwith "a cancelled check changes nothing"
```

## What the Compiler Does Not Check

- **Incomplete matches**, unless FS0025 is an error.
- **Code in the same module as a private case.**
  It can build `UnitQuantity 0` directly.
  Keep each constrained type and its module apart from other code.
- **Reflection-based serializers.**
  They can build a private case.
  Deserialize into a raw stage type, then call `create`.
