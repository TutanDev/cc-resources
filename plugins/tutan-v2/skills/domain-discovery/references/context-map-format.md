# CONTEXT-MAP.md Format

A repository with one bounded context needs no context map.
Create `CONTEXT-MAP.md` at the root when a second context appears.

## Structure

```md
# Context Map

## Contexts

- [Ordering](./src/ordering/): takes and tracks customer orders. Core.
- [Billing](./src/billing/): invoices delivered orders and collects payment. Supporting.
- [Shipping](./src/shipping/): picks, packs and dispatches. Supporting.
- [Address Checking](https://example.com/address-api): an outside service. Generic.

## Relationships

- **Ordering → Shipping**, Customer/Supplier: Ordering emits **Order Placed**, and Shipping starts picking from it.
- **Ordering → Billing**, Customer/Supplier: Ordering emits **Billable Order Placed**, and Billing creates an **Invoice** from it.
- **Ordering → Address Checking**, Anti-Corruption Layer: Ordering translates the service's address model into its own **Checked Address**.
```

Each context links to the folder that holds its `GLOSSARY.md`, `WORKFLOWS.md`, `QUESTIONS.md` and `docs/adr/`.

## Kinds of Context

- **Core**: where the business wins or loses.
  It gets the most modeling effort.
- **Supporting**: needed, but not what sets the business apart.
- **Generic**: a solved problem, a candidate for an off-the-shelf product or an outside service.

## Kinds of Relationship

| Relationship | Who sets the contract | Use when |
|---|---|---|
| Shared Kernel | Both teams together | Two contexts must agree on a small set of shared types. This is the only relationship in which two contexts use the same domain types, and the map must list those types. |
| Customer/Supplier | The downstream context states its needs, and the upstream one meets them | The downstream context has specific requirements the upstream team accepts. |
| Conformist | The upstream context, as it is | The downstream context adopts an outside or legacy model unchanged. |
| Anti-Corruption Layer | Neither: a translator sits between them | The other model does not fit yours, and you must not let it in. |

Name, for each relationship, what crosses the boundary: which events, which commands, or which queries.
`tutan-v2:domain-implementation` builds a translation at each of those crossings, except inside a Shared Kernel.
