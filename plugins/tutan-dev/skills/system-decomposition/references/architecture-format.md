# ARCHITECTURE.md Format

`ARCHITECTURE.md` is the map of where change lands.
A reader with a new requirement opens it to find the component that holds the volatility.
An agent opens it before adding code, to find the layer and the module.
It sits at the repository root, beside the domain docs, and covers the whole system, even when the domain docs are split into contexts.

## Contents

- Structure
- Entry Rules

## Structure

```md
# Architecture

The shop sells hardware to consumers and to wholesale customers.
Core workflows: Place Order, Fulfil Order.

## Volatilities

| Volatility | Evidence | Held by |
|---|---|---|
| How customers pay | Cards today; two wholesale customers asked to pay by invoice (Q4) | Payments Access |
| How prices are set | Promotions change monthly; wholesale customers get tiered prices | Pricing |
| How customers hear about their orders | Email today; support asked for text messages | Notifications Access |
| Which devices customers use | Web today; a mobile app is planned | Clients |

## Kept as Data

- Tax rate per country: a table in the price list.
  A new country adds a row.
- Order size limits: settings.

## Components

### Clients

- **Web Shop** (`src/clients/web`): customers place and track orders.
- **Shop CLI** (`src/clients/shop-cli`): sends any command or query and prints the result.
  Support staff and agents use it.
- **Fulfilment Listener** (`src/clients/fulfilment-listener`): turns **Order Placed** into the Fulfil Order command.

### Workflows

- **Sales** (`src/workflows/sales`): Place Order, Cancel Order, Change Shipping Address.
  Queries: Find Order, List Open Orders.
- **Fulfilment** (`src/workflows/fulfilment`): Fulfil Order, Ship Order.
  Queries: List Orders To Ship.

### Decisions

- **Pricing** (`src/decisions/pricing`): prices an order line for a customer.

### Resource Access

- **Orders Access** (`src/access/orders`): Record Placed Order, Load Placed Order, Record Shipment.
  Resource: the orders database.
- **Payments Access** (`src/access/payments`): Charge, Refund.
  Resource: the payment provider.
- **Notifications Access** (`src/access/notifications`): Tell Customer.
  Resource: the email service.

### Resources

- The orders database: PostgreSQL.
- The payment provider: Stripe.
- The email service: the provider's HTTP API.

### Utilities

- Logging: the platform logger.
- Command dispatch: in process.
  Logs every command and its outcome, and authenticates the sender.

## Deviations

- Fulfilment reads stock levels from the warehouse system's database directly, for speed (ADR-0006).

## Enforcement

- `npm run check:architecture` refuses every call that the call rules forbid, except the deviations above.
  It runs locally and in CI on every pull request.
```

## Entry Rules

- **Volatilities** has one row per volatility, named after what changes, with no technology: "How customers pay", not "Stripe".
  - **Evidence** says why the volatility is real: a stated plan, a second case today, a history of changes, or a third party in control.
    A volatility without evidence goes to `QUESTIONS.md` instead.
  - **Held by** names exactly one component, or the client layer.
    A volatility held by two components is not held.
    A volatility held by none is a gap: write a question.
- **Kept as Data** lists the variations with a closed list of cases, and what holds each one.
  They are written down so that nobody builds a component for them later.
  When one of them starts to bring new behavior, move it to **Volatilities**.
- **Components** has one bullet per component, grouped by layer, with its module path and one line on what it owns.
  - The module path shows the layer, by a folder per layer or by the layer's suffix.
  - Name modules, not files.
  - A workflow module lists its commands by their names in `WORKFLOWS.md`, and its queries.
  - A resource access lists its verbs and its resource.
  - Write names in glossary words, with spaces.
    The code changes only the casing: Record Placed Order becomes `RecordPlacedOrder`.
  - A client says who uses it, or which event it listens for.
- Name a technology only under **Resources** and **Utilities**.
- A program that people and agents operate over time adds the sections of `tutan-dev:liquid-software`.
  Kernel, Mod Contract, Catalog, Way In, Files, Safety, Generated and Processes go between **Components** and **Deviations**, and Acceptance goes last.
  Its mods are clients, and its dispatcher and mod host are utilities.
- **Deviations** lists every call rule the code breaks on purpose, and every principle of `tutan-dev:liquid-software` that the program defers.
  Each line has its reason, and its ADR when it has one.
  A deferred principle also says what brings it back.
  Remove the line when the code follows the rule again.
- **Enforcement** names the command that checks the call rules, and where it runs.
  Its exceptions are the lines under **Deviations**, by name, and nothing else.
  A call rule that no check holds yet is listed here as unchecked, with what stops the check.
- Write only what the user confirmed.
  When nobody can answer, as in an unattended run, write your best choice, and record it in `QUESTIONS.md`, marked `Assumed:`, until the user confirms it.
  Update the file in the same change as the code that moves a boundary.
