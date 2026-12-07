---
name: client-implementation
description: "Builds clients that people value and that stay trivial and disposable: screens, views, CLIs, HTTP endpoints, scheduled jobs, webhook handlers, event listeners, bots and agent tools that only send commands, read state, listen to events and render every outcome. The message is the application: a client knows the commands, events and outcomes that WORKFLOWS.md lists, and nothing behind them. Use when building or changing what a screen, page, form, panel, controller, endpoint, CLI command, job or listener sends to the system or shows from it, when wiring a client to the domain, or when business rules or call sequences show up in client code. Not for visual styling, or for the workflows behind the commands (tutan-dev:domain-implementation)."
---

# Client Implementation

A client is how a person or another program reaches the system: a screen, a CLI, an HTTP endpoint, a scheduled job, a webhook, an agent's tool.
For the people who use the system, the client is the system, so build it with care: every outcome shown, every refusal explained, and nothing reduced to "Something went wrong".
For the code, the client is the layer that changes most, so keep it trivial: it holds no rule and no state that matters, and you can delete it and build another without losing a behavior.

The two goals help each other.
A client can show every ending well because the core names every ending, and it can stay trivial because the core decides everything.

Read `ARCHITECTURE.md` when it exists: it lists the clients, the queries each workflow module answers, and, in a liquid program, the catalog and the mod contract.

## The Message Is the Application

The system is the set of messages it accepts and emits:

- **Commands** ask for a change, one per intent: Place Order, Rename Restaurant.
  The core can refuse a command.
  `WORKFLOWS.md` specifies each one, with its rules and every way it ends.
- **Events** state that something changed, in the past tense: Order Placed.
  Only the core produces them, as each workflow's **Emits** lists.
- **Queries** read the current state and change nothing.
  A workflow module answers them, and `ARCHITECTURE.md` lists them under the module.

The commands and the queries are the catalog: every message the dispatcher accepts.
A client knows these messages and their shapes, and nothing behind them.
It never names a workflow module, a decision, a resource access or a table.
The core can split or merge its modules and every client keeps working.
A client can be replaced and the core never notices.

Several clients can take part in one workflow: the mobile app sends the command, and the dashboard shows the event.
To add a reaction, such as a message to the customer when an order ships, add a listener for the event.
The code of the workflow that emits the event does not change.

The property comes from the contract, not from the transport.
Every command goes through one dispatcher, the one place that logs, authenticates and measures each command.
In one process, the dispatcher is a function that hands each command to the workflow the composition root built.
Across processes, it sends through a queue or a message bus.
Write client code that reads the same either way, and add a bus only when one process stops being enough.

The idea comes from Juval Löwy's *Righting Software*, where the message bus makes it a pattern: the message is the application.

## What a Client Does

- **Sends one command per intent.**
  One action of the person is one command.
  When one intent needs two commands, a workflow is missing.
  Ask the user, and load `tutan-dev:domain-discovery` to record it.
  A client that sends A, then B, then C has become the workflow.
- **Renders every ending.**
  Match on the command's outcome union and its error union, with one arm per case and no catch-all, as `tutan-dev:domain-implementation` asks of every caller.
  Show each refusal in words the person can act on, and keep its rule ID in a comment beside the message.
  Show an outcome that is neither a success nor a refusal as what it is: "Placed, address unchecked" is not "Placed".
- **Shows the state the core reports.**
  Read the starting state with a query, and keep it current from events.
  Show a change as pending until its outcome or its event arrives, never as done because the command was sent.
- **Parses with the core's own parser.**
  To flag a bad field before sending, call the same `create` that the core uses.
  Never write a second copy of the rule: a copied pattern drifts, and the two copies disagree in production.
- **Keeps view state only**: a draft, a scroll position, a hover, a drag in progress.
  State that must survive closing the client belongs to the core.
  In a program that people and agents operate over time, the layout, the open tabs, the focus and the selection are state too: commands change them, so that a script and an agent can read and set them, as `tutan-dev:liquid-software` says.
- **Asks the person, because the core never does.**
  A command with missing input refuses, and names the missing fields.
  The client decides what to do next: show a form, use a default the person chose, or fail, as a CLI or an agent tool does.
  When a workflow needs the person's answer to go on, it ends in an outcome that asks, and the client sends the answer as the next command.

## What a Client Never Does

- **Decide.**
  A total, a price, an eligibility or a status that the person relies on comes from the core.
  Which items a person may act on is a rule too.
  Sorting and formatting for display are the client's job.
- **Call past the core**: no database, no resource access, no third-party API, no decision.
- **Publish an event.**
  A client says what a person wants, with a command.
  An analytics event such as "button clicked" is telemetry: it goes to a utility, not into the system's events.
- **Put the actor in the message.**
  The trusted boundary attaches who acts, from the session or from the authenticated sender.
- **Write around the workflows.**
  Jobs, imports, admin screens and listeners are clients too: each one turns a trigger into a command.

## Prove It Is Disposable

Ask: could a second client, such as a CLI or a test script, do everything this one does, with only the commands, queries and events?
If not, a behavior lives in this client.
Move the behavior into a workflow, then delete it from the client.

- Build a scripted client beside the first UI: a CLI, or a test harness that sends commands.
  It proves that the catalog is complete, and it is how an agent drives the system.
  In a program that people and agents operate over time, that scripted client is the program's own CLI (`tutan-dev:liquid-software`, L7), and a `verify-<app>` skill drives the program through it.
- Test rules through commands, with no client at all.
  Test a client by what it shows: for each outcome and each refusal, the view shows the right thing.

## Example

A view for a Place Order command that ends in `Placed`, `PlacedAddressUnchecked` or `AddressNotFound`, and refuses with R1 or R3:

```
type PlaceOrderOutcome =
    | Placed(events)
    | PlacedAddressUnchecked(events)
    | AddressNotFound(matches: List<CheckedAddress>)
type PlaceOrderError =
    | InvalidField(field: String, reason: String)
    | UnknownProduct(code: ProductCode)   // R1
    | NoOrderLines                        // R3
    | PriceListUnavailable

fn onPlaceOrder(draft: OrderDraft) =
    view.showPending()
    match send(PlaceOrder(draft.toOrderForm())).await {
        Ok(Placed(_)) => view.showPlaced(),
        Ok(PlacedAddressUnchecked(_)) => view.showPlaced(note: "We will check your address and contact you if it needs a change."),
        Ok(AddressNotFound(matches)) => view.offerAddresses(matches),   // the pick goes out as a new Place Order
        Err(InvalidField(field, reason)) => view.markField(field, reason),
        Err(UnknownProduct(code)) => view.markLine(code, "This product is no longer sold."),    // R1
        Err(NoOrderLines) => view.showMessage("Add at least one product."),                     // R3
        Err(PriceListUnavailable) => view.showRetry("Prices are unavailable. Try again in a minute."),
    }

on(OrderShipped, fn(event) -> view.markShipped(event.orderId))
```

`AddressNotFound` is an outcome that asks.
The core never waits for the person: the view offers the matches, and the person's pick goes out as a new Place Order.

The view holds no rule.
It does not know why a product is unknown, how prices are found or when an order ships.
A new outcome breaks the build here, which is where the person needs to see it.
