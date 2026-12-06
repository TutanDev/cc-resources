# C#

How each construct of `SKILL.md` looks in C#, from C# 9 on.
The snippets form one file, in order, and compile together with nullable reference types enabled.

## Contents

- Construct Map
- Result
- Constrained Types
- Unions and Complete Matches
- Records and Stages
- Errors and Events
- Workflows and Dependencies
- Outcomes and Shared Workflows
- Tests
- What the Compiler Does Not Check

## Construct Map

| Notation | C# |
|---|---|
| `type X = private String` | A `sealed record` with a private constructor and a get-only property, or a `readonly struct` for values on a hot path |
| `{ a: A, b: B }` | A positional `sealed record`, when every field is already a domain type |
| `A \| B` union | An abstract record with a private constructor and nested sealed records as its cases |
| `match` | A `switch` expression, or an abstract `Match` method when a union has many consumers |
| `Option<T>` | `T?` with nullable reference types enabled and their warnings treated as errors, or the library's `Option` |
| `Result<T, E>` | The `Result<T, E>` below, or the project's library |
| `NonEmptyList<T>` | The `NonEmptyList<T>` class below |
| `Async<T>` | The project's task type: `Task<T>`, `ValueTask<T>`, or the engine's own |
| `let x = step()?` | `if (!step().TryGet(out var x, out var error)) return Result.Fail(error);`, or LINQ query syntax for a straight chain |
| A workflow factory | A static `Create` method that takes delegates and returns the workflow delegate |
| A **Uses** block | A call to the shared outcome union's `Match`, with one argument per case |

If the project already has a functional library, use its `Result`.
If that `Result` has no type parameter for the error, keep the error union anyway, and convert each case to the library's error once, at the edge of the workflow, with a stable code per case.
Callers then branch on the code, never on message text.

## Result

```csharp
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

public abstract record Result<T, E>
{
    private Result() { }

    public sealed record Ok(T Value) : Result<T, E>;
    public sealed record Err(E Error) : Result<T, E>;

    public static implicit operator Result<T, E>(T value) => new Ok(value);
    public static implicit operator Result<T, E>(Failure<E> failure) => new Err(failure.Error);

    public bool TryGet(out T value, out E error)
    {
        switch (this)
        {
            case Ok ok: value = ok.Value; error = default!; return true;
            case Err err: value = default!; error = err.Error; return false;
            default: throw new InvalidOperationException("Result has only two cases.");
        }
    }

    public R Match<R>(Func<T, R> ok, Func<E, R> err) =>
        TryGet(out var value, out var error) ? ok(value) : err(error);
}

public readonly struct Failure<E>
{
    public E Error { get; }
    public Failure(E error) => Error = error;
}

public static class Result
{
    public static Failure<E> Fail<E>(E error) => new(error);

    public static Result<U, E> Map<T, U, E>(this Result<T, E> r, Func<T, U> f) =>
        r.TryGet(out var value, out var error) ? new Result<U, E>.Ok(f(value)) : new Result<U, E>.Err(error);

    public static Result<U, E> Bind<T, U, E>(this Result<T, E> r, Func<T, Result<U, E>> f) =>
        r.TryGet(out var value, out var error) ? f(value) : new Result<U, E>.Err(error);

    public static Result<T, F> MapError<T, E, F>(this Result<T, E> r, Func<E, F> f) =>
        r.TryGet(out var value, out var error) ? new Result<T, F>.Ok(value) : new Result<T, F>.Err(f(error));

    // LINQ query syntax: `from a in A from b in B(a) select ...` is the C# form of `?` for a straight chain.
    public static Result<U, E> Select<T, U, E>(this Result<T, E> r, Func<T, U> f) => r.Map(f);

    public static Result<V, E> SelectMany<T, U, V, E>(
        this Result<T, E> r, Func<T, Result<U, E>> bind, Func<T, U, V> project) =>
        r.Bind(t => bind(t).Map(u => project(t, u)));

    // Ok with every value, or the first Err.
    public static Result<IReadOnlyList<U>, E> Traverse<T, U, E>(
        this IEnumerable<T> items, Func<T, int, Result<U, E>> f)
    {
        var values = new List<U>();
        var index = 0;
        foreach (var item in items)
        {
            if (!f(item, index++).TryGet(out var value, out var error)) return new Result<IReadOnlyList<U>, E>.Err(error);
            values.Add(value);
        }
        return new Result<IReadOnlyList<U>, E>.Ok(values);
    }

    // Ok with every value, or Err with every error: for forms, where the user fixes all fields at once.
    public static Result<IReadOnlyList<T>, IReadOnlyList<E>> CollectAll<T, E>(params Result<T, E>[] results)
    {
        var values = new List<T>();
        var errors = new List<E>();
        foreach (var r in results)
        {
            if (r.TryGet(out var value, out var error)) values.Add(value);
            else errors.Add(error);
        }
        return errors.Count == 0
            ? new Result<IReadOnlyList<T>, IReadOnlyList<E>>.Ok(values)
            : new Result<IReadOnlyList<T>, IReadOnlyList<E>>.Err(errors);
    }
}
```

- `return value;` and `return Result.Fail(error);` convert to the declared `Result<T, E>`.
  C# ignores a user-defined conversion from an interface type, so when `T` is an interface, write `new Result<T, E>.Ok(value)`.
- Use `TryGet` where a step needs early returns or conditions.
  Use query syntax where each step only feeds the next.

## Constrained Types

```csharp
/// A whole number from 1 to 1000 (WORKFLOWS.md, Place Order).
public sealed record UnitQuantity
{
    public int Value { get; }
    private UnitQuantity(int value) => Value = value;

    public static Result<UnitQuantity, string> Create(int raw) =>
        raw is >= 1 and <= 1000
            ? new UnitQuantity(raw)
            : Result.Fail($"A unit quantity is a whole number from 1 to 1000, not {raw}.");
}

/// "W" then 4 digits.
public sealed record WidgetCode
{
    public string Value { get; }
    private WidgetCode(string value) => Value = value;

    public static Result<WidgetCode, string> Create(string raw) =>
        raw.Length == 5 && raw[0] == 'W' && raw.Skip(1).All(char.IsDigit)
            ? new WidgetCode(raw)
            : Result.Fail($"'{raw}' is not a widget code.");
}

/// "G" then 3 digits.
public sealed record GizmoCode
{
    public string Value { get; }
    private GizmoCode(string value) => Value = value;

    public static Result<GizmoCode, string> Create(string raw) =>
        raw.Length == 4 && raw[0] == 'G' && raw.Skip(1).All(char.IsDigit)
            ? new GizmoCode(raw)
            : Result.Fail($"'{raw}' is not a gizmo code.");
}

public sealed record OrderId
{
    public string Value { get; }
    private OrderId(string value) => Value = value;

    public static Result<OrderId, string> Create(string? raw) =>
        string.IsNullOrWhiteSpace(raw) ? Result.Fail("An order ID is required.") : new OrderId(raw!);
}

/// A price, at least zero.
public readonly struct Price : IEquatable<Price>
{
    public decimal Value { get; }
    private Price(decimal value) => Value = value;

    public static Result<Price, string> Create(decimal raw) =>
        raw >= 0 ? new Price(raw) : Result.Fail($"A price is at least zero, not {raw}.");

    public static Price Zero => default;
    public Price Times(UnitQuantity quantity) => new(Value * quantity.Value);
    public Price Plus(Price other) => new(Value + other.Value);

    public bool Equals(Price other) => Value == other.Value;
    public override bool Equals(object? obj) => obj is Price other && Equals(other);
    public override int GetHashCode() => Value.GetHashCode();
}
```

Choose the shape by what its default value means:

| Shape | Use when | Watch for |
|---|---|---|
| `sealed record` with a private constructor and get-only properties | The default would be illegal, as zero is for `UnitQuantity` | One allocation per value |
| `readonly struct` with a private constructor | Small values on a hot path, whose default is legal, as zero is for `Price` | `default(T)` skips `Create`: make the default a legal value, or treat it as absent |
| Positional record, `record X(string Value)` | Never for a constrained type | Its public constructor and `with` skip `Create` |

Properties are get-only, never `init`: a `with` expression can set an `init` property and skip `Create`.

## Unions and Complete Matches

```csharp
public abstract record ProductCode
{
    private ProductCode() { }

    public sealed record Widget(WidgetCode Code) : ProductCode;
    public sealed record Gizmo(GizmoCode Code) : ProductCode;

    public static Result<ProductCode, string> Create(string raw) =>
        raw.StartsWith("W") ? WidgetCode.Create(raw).Map(code => (ProductCode)new Widget(code))
        : raw.StartsWith("G") ? GizmoCode.Create(raw).Map(code => (ProductCode)new Gizmo(code))
        : Result.Fail($"'{raw}' is not a product code.");

    // One parameter per case: adding a case breaks every caller at compile time.
    public R Match<R>(Func<WidgetCode, R> widget, Func<GizmoCode, R> gizmo) => this switch
    {
        Widget w => widget(w.Code),
        Gizmo g => gizmo(g.Code),
        _ => throw new InvalidOperationException($"Unhandled {GetType().Name}"),
    };

    public string Value => Match(widget: w => w.Value, gizmo: g => g.Value);
}
```

- The private constructor stops other code from adding a case.
  A non-sealed record still has a protected copy constructor, which C# refuses to make private, so a record elsewhere can derive from the union through it.
  The set is closed by convention, not by the compiler.
- C# does not check that a `switch` over record cases is complete.
  Give a union with many consumers a `Match` with one parameter per case, and keep the one `switch` inside it, with a default arm that reports a defect.
- If your C# version has native union types, prefer them over this encoding.
- A case without data is a singleton: `public static readonly NoData Instance = new();`.

## Records and Stages

```csharp
public sealed class NonEmptyList<T>
{
    public T First { get; }
    public IReadOnlyList<T> Rest { get; }
    private NonEmptyList(T first, IReadOnlyList<T> rest) { First = first; Rest = rest; }

    public IEnumerable<T> All => new[] { First }.Concat(Rest);

    public static Result<NonEmptyList<T>, E> From<E>(IReadOnlyList<T> items, E ifEmpty) =>
        items.Count == 0
            ? Result.Fail(ifEmpty)
            : new NonEmptyList<T>(items[0], items.Skip(1).ToArray());
}

// Raw: nothing in it is checked.
public sealed record OrderLineForm(string? ProductCode, string? Quantity);
public sealed record OrderForm(string? OrderId, IReadOnlyList<OrderLineForm> Lines);

public sealed record ValidatedOrderLine(ProductCode ProductCode, UnitQuantity Quantity);
public sealed record ValidatedOrder(OrderId OrderId, NonEmptyList<ValidatedOrderLine> Lines);

public sealed record PricedOrderLine(ValidatedOrderLine Line, Price LinePrice);
public sealed record PricedOrder(OrderId OrderId, IReadOnlyList<PricedOrderLine> Lines, Price AmountToBill);
```

- A positional record is fine when every field is a domain type: any combination of valid parts is a valid whole.
- Collections are `IReadOnlyList<T>` built from a copy, never a caller's `List<T>`.
- Record equality compares collections by reference.
  Override `Equals` when value equality over the items matters.
- An entity compares by ID: a `sealed record` that overrides `Equals(T? other)` and `GetHashCode()` to use the ID only.

## Errors and Events

```csharp
public abstract record PlaceOrderError
{
    private PlaceOrderError() { }

    public sealed record InvalidField(string Field, string Reason) : PlaceOrderError;
    public sealed record UnknownProduct(ProductCode Code) : PlaceOrderError; // R1
    public sealed record NoOrderLines : PlaceOrderError                    // R3
    {
        public static readonly NoOrderLines Instance = new();
    }
    public sealed record PriceListUnavailable : PlaceOrderError
    {
        public static readonly PriceListUnavailable Instance = new();
    }
}

public sealed record OrderPlaced(PricedOrder Order);

public abstract record PlaceOrderEvent
{
    private PlaceOrderEvent() { }
    public sealed record Placed(OrderPlaced Event) : PlaceOrderEvent;
}
```

## Workflows and Dependencies

```csharp
public delegate bool CheckProductExists(ProductCode code);
public delegate Task<Result<Price, PlaceOrderError>> GetProductPrice(ProductCode code);
public delegate Task<Result<IReadOnlyList<PlaceOrderEvent>, PlaceOrderError>> PlaceOrder(OrderForm form);

public static class PlaceOrderWorkflow
{
    public static PlaceOrder Create(CheckProductExists check, GetProductPrice getPrice) =>
        async form =>
        {
            if (!ValidateOrder(check, form).TryGet(out var validated, out var invalid)) return Result.Fail(invalid);
            if (!(await PriceOrder(getPrice, validated)).TryGet(out var priced, out var unpriced)) return Result.Fail(unpriced);
            return new Result<IReadOnlyList<PlaceOrderEvent>, PlaceOrderError>.Ok(CreateEvents(priced));
        };

    static Func<string, PlaceOrderError> Invalid(string field) =>
        reason => new PlaceOrderError.InvalidField(field, reason);

    static Result<ValidatedOrderLine, PlaceOrderError> ValidateLine(CheckProductExists check, OrderLineForm form, int index)
    {
        var field = $"lines[{index}]";
        if (!ProductCode.Create(form.ProductCode ?? "").MapError(Invalid($"{field}.productCode")).TryGet(out var code, out var error))
            return Result.Fail(error);
        var quantity = int.TryParse(form.Quantity, out var raw) ? UnitQuantity.Create(raw) : Result.Fail("not a whole number");
        if (!quantity.MapError(Invalid($"{field}.quantity")).TryGet(out var parsed, out error))
            return Result.Fail(error);
        if (!check(code)) return Result.Fail<PlaceOrderError>(new PlaceOrderError.UnknownProduct(code)); // R1
        return new ValidatedOrderLine(code, parsed);
    }

    static Result<ValidatedOrder, PlaceOrderError> ValidateOrder(CheckProductExists check, OrderForm form) =>
        from orderId in OrderId.Create(form.OrderId).MapError(Invalid("orderId"))
        from lines in form.Lines.Traverse((line, index) => ValidateLine(check, line, index))
        from nonEmpty in NonEmptyList<ValidatedOrderLine>.From(lines, (PlaceOrderError)PlaceOrderError.NoOrderLines.Instance) // R3
        select new ValidatedOrder(orderId, nonEmpty);

    static async Task<Result<PricedOrder, PlaceOrderError>> PriceOrder(GetProductPrice getPrice, ValidatedOrder order)
    {
        var lines = new List<PricedOrderLine>();
        foreach (var line in order.Lines.All)
        {
            if (!(await getPrice(line.ProductCode)).TryGet(out var price, out var error)) return Result.Fail(error); // read
            lines.Add(new PricedOrderLine(line, price.Times(line.Quantity)));
        }
        var total = lines.Aggregate(Price.Zero, (sum, l) => sum.Plus(l.LinePrice)); // decide
        return new PricedOrder(order.OrderId, lines, total);
    }

    static IReadOnlyList<PlaceOrderEvent> CreateEvents(PricedOrder order) =>
        new PlaceOrderEvent[] { new PlaceOrderEvent.Placed(new OrderPlaced(order)) };
}
```

- The delegate names the workflow's signature, so the signature is the documentation.
- The composition root calls `PlaceOrderWorkflow.Create` once, with the real catalog and price list.
- Inside a module, pass delegates.
  Between modules, layers or assemblies, a contract can stay an interface, when the project's architecture says so.

## Outcomes and Shared Workflows

A shared workflow returns its outcome union.
Give the union a `Match` with one parameter per case, and let each caller map every outcome through it.

```csharp
/// The address as the customer typed it, not blank.
public sealed record ShippingAddress
{
    public string Value { get; }
    private ShippingAddress(string value) => Value = value;

    public static Result<ShippingAddress, string> Create(string? raw) =>
        string.IsNullOrWhiteSpace(raw) ? Result.Fail("An address is required.") : new ShippingAddress(raw!);
}

/// Proof that the address checking service found the address.
public sealed record CheckedAddress
{
    public string Value { get; }
    private CheckedAddress(string value) => Value = value;

    /// Only the adapter of the address checking service, in this assembly, calls this.
    internal static CheckedAddress FoundByService(string address) => new(address);
}

public abstract record ConfirmAddressOutcome
{
    private ConfirmAddressOutcome() { }

    public sealed record Confirmed(CheckedAddress Address) : ConfirmAddressOutcome;
    public sealed record Corrected(CheckedAddress Address) : ConfirmAddressOutcome;
    public sealed record Unverified(ShippingAddress Address) : ConfirmAddressOutcome;
    public sealed record Cancelled : ConfirmAddressOutcome
    {
        public static readonly Cancelled Instance = new();
    }

    // One parameter per case: a new outcome breaks every caller at compile time.
    public R Match<R>(
        Func<Confirmed, R> confirmed,
        Func<Corrected, R> corrected,
        Func<Unverified, R> unverified,
        Func<Cancelled, R> cancelled) => this switch
    {
        Confirmed c => confirmed(c),
        Corrected c => corrected(c),
        Unverified u => unverified(u),
        Cancelled c => cancelled(c),
        _ => throw new InvalidOperationException($"Unhandled {GetType().Name}"),
    };
}

public delegate Task<ConfirmAddressOutcome> ConfirmAddress(ShippingAddress typed);

public abstract record ChangeShippingAddressError
{
    private ChangeShippingAddressError() { }

    public sealed record AddressNotVerified : ChangeShippingAddressError // R4
    {
        public static readonly AddressNotVerified Instance = new();
    }
}

public static class ChangeShippingAddress
{
    // The Uses block of Change Shipping Address, as code.
    public static Result<CheckedAddress?, ChangeShippingAddressError> AddressChangeFor(ConfirmAddressOutcome outcome) =>
        outcome.Match<Result<CheckedAddress?, ChangeShippingAddressError>>(
            confirmed: c => c.Address,
            corrected: c => c.Address,
            unverified: _ => Result.Fail<ChangeShippingAddressError>(ChangeShippingAddressError.AddressNotVerified.Instance), // R4
            cancelled: _ => new Result<CheckedAddress?, ChangeShippingAddressError>.Ok(null)); // nothing changes
}
```

`internal` keeps the proof type's constructor out of other assemblies.
Inside the assembly, only the adapter of the address checking service may call it.

## Tests

Write these with the project's test framework.
They need no mocking library, because the dependencies are delegates.

```csharp
public static class PlaceOrderTests
{
    static void Expect(bool condition, string what)
    {
        if (!condition) throw new Exception($"Failed: {what}");
    }

    static OrderForm Form(params (string Code, string Quantity)[] lines) =>
        new("O-1", lines.Select(l => new OrderLineForm(l.Code, l.Quantity)).ToArray());

    static readonly GetProductPrice AnyPrice = _ =>
        Task.FromResult(Price.Create(10m).MapError(_ => (PlaceOrderError)PlaceOrderError.PriceListUnavailable.Instance));

    public static async Task Run()
    {
        var unknown = await PlaceOrderWorkflow.Create(_ => false, AnyPrice)(Form(("W1234", "2")));
        Expect(unknown is Result<IReadOnlyList<PlaceOrderEvent>, PlaceOrderError>.Err { Error: PlaceOrderError.UnknownProduct },
            "R1: an unknown product code refuses the order");

        var empty = await PlaceOrderWorkflow.Create(_ => true, AnyPrice)(Form());
        Expect(empty is Result<IReadOnlyList<PlaceOrderEvent>, PlaceOrderError>.Err { Error: PlaceOrderError.NoOrderLines },
            "R3: a form without lines refuses the order");

        Expect(UnitQuantity.Create(1).TryGet(out _, out _) && UnitQuantity.Create(1000).TryGet(out _, out _), "1 and 1000 are unit quantities");
        Expect(!UnitQuantity.Create(0).TryGet(out _, out _) && !UnitQuantity.Create(1001).TryGet(out _, out _), "0 and 1001 are not");

        Expect(ShippingAddress.Create("1 Main St").TryGet(out var typed, out _), "a typed address is accepted");
        Expect(ChangeShippingAddress.AddressChangeFor(new ConfirmAddressOutcome.Unverified(typed)) is
                Result<CheckedAddress?, ChangeShippingAddressError>.Err { Error: ChangeShippingAddressError.AddressNotVerified },
            "R4: an unverified address refuses the change");
        Expect(ChangeShippingAddress.AddressChangeFor(ConfirmAddressOutcome.Cancelled.Instance) is
                Result<CheckedAddress?, ChangeShippingAddressError>.Ok { Value: null },
            "a cancelled check changes nothing");
    }
}
```

## What the Compiler Does Not Check

- **Complete matches over record cases.**
  Only the `Match` method makes a new case a compile error.
- **Default values.**
  `default(T)` builds a struct without `Create`, and `default!` builds a null reference.
  Keep both out of domain code.
- **Reflection and serializers.**
  They can call a private constructor or set a get-only property.
  Deserialize into a raw stage type, then call `Create`.
- **Older compilers.**
  Records need C# 9.
  On targets older than .NET 5, such as .NET Standard 2.x, add the `IsExternalInit` shim that records need.
