---
name: resource-access
description: "Builds resource access: the adapters that connect a system's core to its resources, such as databases, files, caches, queues, third-party APIs, devices and engine assets, through atomic business verbs in domain words, with every storage, wire and vendor shape kept behind the contract. Covers DTOs, persistence, versions of stored data, and resource failures as domain cases. Use when writing a repository, a data access or persistence module, a DTO or serializer for stored or sent data, an adapter or SDK wrapper for an outside API or service, or a data migration, or when SQL, HTTP, ORM or SDK types appear in domain code. Not for the domain types and workflows themselves (tutan-dev:domain-implementation)."
---

# Resource Access

The core never touches a resource.
A workflow reads the facts that **Needs** lists in `WORKFLOWS.md`, and writes the state it ends in.
`tutan-dev:domain-implementation` makes each read and each write a function type that the workflow takes as a parameter.
Resource access implements those functions against a resource.
It is the adapter, and the resource is whatever it adapts to.

A resource is state that outlives the process, or code you do not own: a database, files, a cache, another system's API or queue, a device, an engine's asset files.
Its volatility is the vendor, the schema, the protocol and the SDK version.
Resource access keeps that change inside itself: swap the resource, and only the resource access and the composition root change.

Read `ARCHITECTURE.md` first when it exists.
The resource may already have a resource access, whose verbs you extend instead of adding a second one.

## Offer Atomic Business Verbs

- Name each verb after the business change or question, in glossary words: `ReserveStock`, `RecordPayment`, `LoadUnpaidInvoice`, `FindOpenBookings`.
  Take and return domain types, such as the stage type that the workflow produced.
- Never offer generic CRUD or raw I/O: `Get(id)`, `Insert(row)`, `Update(entity)`, `Delete(id)`, `Save(entity)`, `Query(sql)`, `Read(path)`.
  A generic repository lets every workflow do anything to every record, and the rules move to whoever calls it.
- Make each verb atomic: it succeeds whole or fails whole.
  A change that must write two records, or the state and its outgoing events, is one verb, and its transaction lives inside the verb.
  A workflow never holds a transaction open across verbs.
- Keep the contract neutral to the resource.
  Rewrite the verb's signature as if the data lived in files, or with another vendor.
  If the signature changes, the resource leaked into it.
- Share the verbs.
  Every workflow that needs the same data uses the same verb.
  When two workflows need different access code for the same data, the verbs name a feature instead of a business operation.
- Group the verbs of one resource in one module.
  The composition root passes each verb as the function type its workflow declared, and a workflow never receives the whole module.

## Keep the Resource's Shapes Inside

- Inside the module, use the resource's own shapes: rows, documents, JSON DTOs, SDK models, serialized assets.
  None of them crosses the contract.
- A domain type never carries serializer attributes, ORM mappings or setters for a mapper.
  A DTO is a separate type of primitives, shaped for the resource.
- Converting a domain value to its DTO always succeeds.
  Converting a DTO back goes through each type's `create` and returns a `Result`: data read back is input, even when your own code wrote it.
- A stored or sent shape is a contract that outlives the code that wrote it.
  Store what the domain means, not how today's types are arranged.
  Add a field as optional, never reuse a name for a new meaning, and convert each old version when you read it.
- Another system's terms stay inside its resource access.
  Its "customer" becomes your **Customer** only through the conversion, and the conversion is where its meaning is checked.
- Never read another bounded context's store, even one in the same database.
  Reach another context through its commands, queries and events.

## Turn Resource Failures Into Domain Cases

- Each failure that a workflow must handle is one case of the verb's own error type, named after the need: `PriceListUnavailable`, not `HttpRequestException` or a timeout code.
  The verb never returns a workflow's error union, because several workflows share the verb.
  Each workflow wraps the case into its own error union, with one `mapErr` where its function type is built.
- A missing record is a value, not a failure.
  Return an option, and let the workflow, or the function type it declares, turn it into the refusal.
- A stored record that fails `create` is a defect or a missing migration.
  Report it with the record's ID, and never skip it or replace it with a default.
- A file that a person edits by hand, such as a settings file or a key table, is input instead.
  When it does not parse, keep its last good version in use and write the reason beside it, as `tutan-dev:liquid-software` says.
- Retries, timeouts and caches belong here, or in a utility that this module calls.
  The workflow sees one result per verb, whatever the resource did to produce it.

## What Resource Access Never Does

- **Decide a business rule.**
  When the store must filter for speed, as in `FindOverdueInvoices(today)`, name the verb after the glossary term, cite the rule ID at the query, and test the query with the same cases as the rule.
- **Call another resource access.**
  A verb that needs two resources owns both.
- **Produce events, listen for them, or start work on its own.**
  Only the workflow produces events, because only the workflow knows that the change matters.
  A verb that stores events beside the state stores the events the workflow returned.
- **Know who calls it.**
  No client name and no workflow name belongs in a verb.

## Test Against the Real Resource

- Test the core with stub functions, and test resource access against the real resource or a real local instance of it.
  A fake proves nothing about a query.
- Write a domain value, read it back, and check that it is equal.
- Make each resource failure happen, and check that the verb returns its case.
- Keep a sample of each old stored version, and check that it still reads.
- When the core's tests use an in-memory resource access, run the same contract tests against it and against the real one.

## Add a Resource in Its Own Change

Add the function type and its resource access in one change, and the workflow that uses them in the next.
When the resource holds a new volatility, load `tutan-dev:system-decomposition` to add it to `ARCHITECTURE.md`.
