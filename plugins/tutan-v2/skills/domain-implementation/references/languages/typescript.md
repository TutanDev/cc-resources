# TypeScript

How each construct of `SKILL.md` looks in TypeScript, with the `strict` compiler options on.
The snippets form one module, in order, and compile together.

## Contents

- Construct Map
- Result
- Constrained Types
- Records and Stages
- Unions and Complete Matches
- Errors and Events
- Workflows and Dependencies
- Outcomes and Shared Workflows
- Tests
- What the Compiler Does Not Check

## Construct Map

| Notation | TypeScript |
|---|---|
| `type X = private String` | A branded type: `string & { readonly [brand]: "X" }`, built only in its `create` |
| `{ a: A, b: B }` | A type of `readonly` properties |
| `A \| B` union | A discriminated union on a `kind` property |
| `match` | `switch (x.kind)` with a `default` that calls `assertNever` |
| `Option<T>` | `T \| undefined` inside the domain, never `null` and `undefined` both |
| `Result<T, E>` | The `Result` type below, or the project's library |
| `NonEmptyList<T>` | `readonly [T, ...T[]]` |
| `Async<T>` | `Promise<T>` |
| `let x = step()?` | `const x = step(); if (!x.ok) return x;` |
| A workflow factory | A function that takes the dependencies and returns an `async` arrow function |
| A **Uses** block | `handle(outcome, { CaseA: ..., CaseB: ... })`, with one key per case |

If the project uses `neverthrow` or `Effect`, use its `Result` or `Effect` instead of the type below.
Their `safeTry` and `Effect.gen` give a shorter form of `?`.

## Result

```ts
export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

export const map = <T, U, E>(r: Result<T, E>, f: (value: T) => U): Result<U, E> =>
  r.ok ? ok(f(r.value)) : r;

export const bind = <T, U, E>(r: Result<T, E>, f: (value: T) => Result<U, E>): Result<U, E> =>
  r.ok ? f(r.value) : r;

export const mapErr = <T, E, F>(r: Result<T, E>, f: (error: E) => F): Result<T, F> =>
  r.ok ? r : err(f(r.error));

// Ok with every value, or the first Err.
export function traverse<T, U, E>(
  items: readonly T[],
  f: (item: T, index: number) => Result<U, E>,
): Result<U[], E> {
  const values: U[] = [];
  for (const [index, item] of items.entries()) {
    const r = f(item, index);
    if (!r.ok) return r;
    values.push(r.value);
  }
  return ok(values);
}

type Values<R extends readonly Result<unknown, unknown>[]> = {
  -readonly [K in keyof R]: R[K] extends Result<infer T, unknown> ? T : never;
};
type ErrorOf<R extends readonly Result<unknown, unknown>[]> =
  R[number] extends Result<unknown, infer E> ? E : never;

// Ok with every value, or Err with every error: for forms, where the user fixes all fields at once.
export function collectAll<const R extends readonly Result<unknown, unknown>[]>(
  ...results: R
): Result<Values<R>, ErrorOf<R>[]> {
  const errors: ErrorOf<R>[] = [];
  const values: unknown[] = [];
  for (const r of results) {
    if (r.ok) values.push(r.value);
    else errors.push(r.error as ErrorOf<R>);
  }
  return errors.length > 0 ? err(errors) : ok(values as Values<R>);
}
```

`if (!x.ok) return x;` is the TypeScript form of `?`.
After the check, the compiler narrows `x` to its `ok` case, so `x.value` needs no cast.

## Constrained Types

```ts
declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: { readonly [K in Name]: true } };

// A whole number from 1 to 1000 (WORKFLOWS.md, Place Order).
export type UnitQuantity = Brand<number, "UnitQuantity">;
export const UnitQuantity = {
  create(raw: number): Result<UnitQuantity, string> {
    return Number.isInteger(raw) && raw >= 1 && raw <= 1000
      ? ok(raw as UnitQuantity)
      : err(`A unit quantity is a whole number from 1 to 1000, not ${raw}.`);
  },
  value: (q: UnitQuantity): number => q,
};

// "W" then 4 digits.
export type WidgetCode = Brand<string, "WidgetCode">;
export const WidgetCode = {
  create(raw: string): Result<WidgetCode, string> {
    return /^W\d{4}$/.test(raw) ? ok(raw as WidgetCode) : err(`'${raw}' is not a widget code.`);
  },
};

// "G" then 3 digits.
export type GizmoCode = Brand<string, "GizmoCode">;
export const GizmoCode = {
  create(raw: string): Result<GizmoCode, string> {
    return /^G\d{3}$/.test(raw) ? ok(raw as GizmoCode) : err(`'${raw}' is not a gizmo code.`);
  },
};

export type OrderId = Brand<string, "OrderId">;
export const OrderId = {
  create(raw: string): Result<OrderId, string> {
    return raw.trim().length > 0 ? ok(raw as OrderId) : err("An order ID is required.");
  },
};

export type Price = Brand<number, "Price">;
```

- The brand exists only for the compiler, so a constrained value costs nothing at run time and compares with `===`.
- The `as UnitQuantity` cast is the private constructor.
  Keep it inside `create`, and refuse it anywhere else in review or with a lint rule, because any other cast skips the check.
- The brand's key is a symbol no other module can name, so it never shows up in autocomplete.
  Brands stack: a `Brand<Cents, "Positive">` is still accepted where `Cents` is expected.
  A helper of the form `T & { _brand: Name }` collapses to `never` when stacked.
- If the project already parses input with Zod, `z.string().brand<"OrderId">()` gives the same static brand, built only by `.parse`.

## Records and Stages

```ts
export type NonEmptyList<T> = readonly [T, ...T[]];
export const isNonEmpty = <T>(items: readonly T[]): items is NonEmptyList<T> => items.length > 0;

// Raw: nothing in it is checked.
export type OrderLineForm = { readonly productCode: string; readonly quantity: string };
export type OrderForm = { readonly orderId: string; readonly lines: readonly OrderLineForm[] };

export type ValidatedOrderLine = { readonly productCode: ProductCode; readonly quantity: UnitQuantity };
export type ValidatedOrder = { readonly orderId: OrderId; readonly lines: NonEmptyList<ValidatedOrderLine> };

export type PricedOrderLine = { readonly line: ValidatedOrderLine; readonly linePrice: Price };
export type PricedOrder = { readonly orderId: OrderId; readonly lines: readonly PricedOrderLine[]; readonly amountToBill: Price };
```

`readonly` is checked at compile time only, and only one level deep.
Mark every level, and build a changed value with a spread (`{ ...order, lines }`) instead of mutating.

Entities compare by ID: `const sameOrder = (a: ValidatedOrder, b: ValidatedOrder) => a.orderId === b.orderId;`.

## Unions and Complete Matches

```ts
export type ProductCode =
  | { readonly kind: "Widget"; readonly code: WidgetCode }
  | { readonly kind: "Gizmo"; readonly code: GizmoCode };

export const ProductCode = {
  create(raw: string): Result<ProductCode, string> {
    if (raw.startsWith("W")) return map(WidgetCode.create(raw), code => ({ kind: "Widget", code }) as const);
    if (raw.startsWith("G")) return map(GizmoCode.create(raw), code => ({ kind: "Gizmo", code }) as const);
    return err(`'${raw}' is not a product code.`);
  },
  value(p: ProductCode): string {
    switch (p.kind) {
      case "Widget":
        return p.code;
      case "Gizmo":
        return p.code;
      default:
        return assertNever(p);
    }
  },
};

export function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}
```

The `default` arm is not a catch-all.
It passes the remaining value to a parameter of type `never`, so the build fails when a new case is not handled.

## Errors and Events

```ts
export type PlaceOrderError =
  | { readonly kind: "InvalidField"; readonly field: string; readonly reason: string }
  | { readonly kind: "UnknownProduct"; readonly code: ProductCode } // R1
  | { readonly kind: "NoOrderLines" } // R3
  | { readonly kind: "PriceListUnavailable" };

export type OrderPlaced = { readonly order: PricedOrder };
export type PlaceOrderEvent = { readonly kind: "Placed"; readonly event: OrderPlaced };
```

## Workflows and Dependencies

```ts
export type CheckProductExists = (code: ProductCode) => boolean;
export type GetProductPrice = (code: ProductCode) => Promise<Result<Price, PlaceOrderError>>;
export type PlaceOrder = (form: OrderForm) => Promise<Result<PlaceOrderEvent[], PlaceOrderError>>;

const invalid = (field: string) => (reason: string): PlaceOrderError => ({ kind: "InvalidField", field, reason });

function validateLine(check: CheckProductExists, form: OrderLineForm, index: number): Result<ValidatedOrderLine, PlaceOrderError> {
  const field = `lines[${index}]`;
  const productCode = mapErr(ProductCode.create(form.productCode), invalid(`${field}.productCode`));
  if (!productCode.ok) return productCode;
  const quantity = mapErr(UnitQuantity.create(Number(form.quantity)), invalid(`${field}.quantity`));
  if (!quantity.ok) return quantity;
  if (!check(productCode.value)) return err({ kind: "UnknownProduct", code: productCode.value }); // R1
  return ok({ productCode: productCode.value, quantity: quantity.value });
}

function validateOrder(check: CheckProductExists, form: OrderForm): Result<ValidatedOrder, PlaceOrderError> {
  const orderId = mapErr(OrderId.create(form.orderId), invalid("orderId"));
  if (!orderId.ok) return orderId;
  const lines = traverse(form.lines, (line, index) => validateLine(check, line, index));
  if (!lines.ok) return lines;
  if (!isNonEmpty(lines.value)) return err({ kind: "NoOrderLines" }); // R3
  return ok({ orderId: orderId.value, lines: lines.value });
}

async function priceOrder(getPrice: GetProductPrice, order: ValidatedOrder): Promise<Result<PricedOrder, PlaceOrderError>> {
  const priced: PricedOrderLine[] = [];
  for (const line of order.lines) {
    const price = await getPrice(line.productCode); // read
    if (!price.ok) return price;
    priced.push({ line, linePrice: (price.value * line.quantity) as Price });
  }
  const amountToBill = priced.reduce((sum, l) => sum + l.linePrice, 0) as Price; // decide
  return ok({ orderId: order.orderId, lines: priced, amountToBill });
}

const createEvents = (order: PricedOrder): PlaceOrderEvent[] => [{ kind: "Placed", event: { order } }];

export const placeOrder =
  (check: CheckProductExists, getPrice: GetProductPrice): PlaceOrder =>
  async form => {
    const validated = validateOrder(check, form);
    if (!validated.ok) return validated;
    const priced = await priceOrder(getPrice, validated.value);
    if (!priced.ok) return priced;
    return ok(createEvents(priced.value));
  };
```

The composition root calls `placeOrder` once, with the real catalog and price list, and hands the returned function to the request handler.

## Outcomes and Shared Workflows

A shared workflow returns its outcome union.
Each caller maps every outcome through `handle`, whose handler record must have one key per case.

```ts
// The address as the customer typed it, not blank.
export type ShippingAddress = Brand<string, "ShippingAddress">;
export const ShippingAddress = {
  create(raw: string): Result<ShippingAddress, string> {
    return raw.trim().length > 0 ? ok(raw as ShippingAddress) : err("An address is required.");
  },
};

// Proof that the address checking service found the address: only its adapter builds one.
export type CheckedAddress = Brand<string, "CheckedAddress">;

export type ConfirmAddressOutcome =
  | { readonly kind: "Confirmed"; readonly address: CheckedAddress }
  | { readonly kind: "Corrected"; readonly address: CheckedAddress }
  | { readonly kind: "Unverified"; readonly address: ShippingAddress }
  | { readonly kind: "Cancelled" };

export type ConfirmAddress = (typed: ShippingAddress) => Promise<ConfirmAddressOutcome>;

// One handler per case: a missing key or an extra one fails the build.
export type Handlers<O extends { readonly kind: string }, R> = {
  readonly [K in O["kind"]]: (outcome: Extract<O, { readonly kind: K }>) => R;
};

export function handle<O extends { readonly kind: string }, R>(outcome: O, handlers: Handlers<O, R>): R {
  const handler = handlers[outcome.kind as O["kind"]] as (o: O) => R;
  return handler(outcome);
}

export type ChangeShippingAddressError = { readonly kind: "AddressNotVerified" }; // R4

// The Uses block of Change Shipping Address, as code.
export const addressChangeFor = (
  outcome: ConfirmAddressOutcome,
): Result<CheckedAddress | undefined, ChangeShippingAddressError> =>
  handle<ConfirmAddressOutcome, Result<CheckedAddress | undefined, ChangeShippingAddressError>>(outcome, {
    Confirmed: o => ok(o.address),
    Corrected: o => ok(o.address),
    Unverified: () => err({ kind: "AddressNotVerified" }), // R4
    Cancelled: () => ok(undefined), // nothing changes
  });
```

A `switch` with `assertNever` works as well.
The handler record reads closer to a **Uses** block, and it cannot fall through.

## Tests

```ts
import assert from "node:assert/strict";

export async function placeOrderTests(): Promise<void> {
  const anyPrice: GetProductPrice = async () => ok(10 as Price);
  const form = (lines: OrderLineForm[]): OrderForm => ({ orderId: "O-1", lines });

  // R1
  const unknown = await placeOrder(() => false, anyPrice)(form([{ productCode: "W1234", quantity: "2" }]));
  assert.deepEqual(unknown, err({ kind: "UnknownProduct", code: { kind: "Widget", code: "W1234" } }));

  // R3
  assert.deepEqual(await placeOrder(() => true, anyPrice)(form([])), err({ kind: "NoOrderLines" }));

  // Unit Quantity limits
  assert.ok(UnitQuantity.create(1).ok && UnitQuantity.create(1000).ok);
  assert.ok(!UnitQuantity.create(0).ok && !UnitQuantity.create(1001).ok && !UnitQuantity.create(1.5).ok);

  // Change Shipping Address maps every outcome of Confirm Address
  const typed = ShippingAddress.create("1 Main St");
  assert.ok(typed.ok);
  assert.deepEqual(addressChangeFor({ kind: "Unverified", address: typed.value }), err({ kind: "AddressNotVerified" }));
  assert.deepEqual(addressChangeFor({ kind: "Cancelled" }), ok(undefined));
}
```

## What the Compiler Does Not Check

- **Casts.**
  `as` and `any` bypass every rule above.
  Keep casts to brands inside `create`, and keep `any` out of the domain.
- **Data from outside.**
  `JSON.parse` returns `any`.
  Parse it into the raw stage type at the edge, then through `create`.
- **Shallow immutability.**
  `readonly` stops reassignment at compile time only.
  Use `Object.freeze` only where outside code can reach a domain value.
- **Structural typing.**
  Two record types with the same properties are interchangeable.
  Brand the IDs, so an `OrderId` is never accepted where a `CustomerId` is expected.
