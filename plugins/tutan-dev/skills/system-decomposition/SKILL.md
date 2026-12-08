---
name: system-decomposition
description: "Splits a system into components by what is likely to change, not by what it does: finds its volatilities with evidence, tells them apart from functionality and from simple variability, puts each one behind one boundary, and places every component in a layer: clients, workflows, decisions, resource access, resources or utilities. Records the map in ARCHITECTURE.md, and backs the call rules with a check that refuses a forbidden call. Use when designing a system or a large feature, splitting code into modules or services, deciding which component or layer a new feature or module belongs in, reviewing a structure where every change touches many places, when adding an architecture test or an import ban between modules, when a requirement or a proposed module is named after a feature or an entity, or when Löwy, Righting Software, Managers, Engines or ResourceAccess come up. Not for domain types and workflows (tutan-dev:domain-implementation)."
---

# System Decomposition

Split the system by what will change, and let the features come from how the parts are composed.

A component built around a feature, such as `Invoicing` or `Reporting`, changes whenever any requirement of that feature changes, and so does every component it calls in sequence.
A component built around a volatility, such as how customers pay, takes the whole change inside it, and the components around it do not notice.
A feature is not a component.
It is a workflow that composes components, and a new requirement is a change to a workflow.

The method comes from Juval Löwy's *Righting Software*.
This skill keeps its decomposition, its layers and most of its call rules.
It makes decisions pure, so a decision never reaches a resource, and it leaves out the service counts, the ratios and the ceremony.

Read `GLOSSARY.md` and `WORKFLOWS.md` first when they exist.
The workflows are what the components must compose, and the glossary gives the components their names.
Read `ARCHITECTURE.md` when it exists, and change that map instead of drawing another.

## Look for Volatility, Not Functionality or Variability

Sort everything the requirements and the user mention into one of three kinds:

| Kind | What it is | Example | What it gets |
|---|---|---|---|
| Functionality | Something the system does | Invoicing, leaderboards, reporting | A workflow that composes components, never a component of its own |
| Variability | Differences you can list completely today, where a new case adds data and no new behavior | Three subscription tiers with different limits, a tax rate per country | A union, a table, a value or a setting |
| Volatility | Open-ended change, where a new case brings new behavior, new dependencies or new ways to fail, and ripples through the code if left exposed | How customers pay: cards today, invoices next, a console store's billing after that | A component that holds it behind a contract the change does not touch |

The split an agent falls into by default is one component per feature or per entity: `BillingService`, `OrderService`, `PlayerManager`.
Recognize it in your own proposal and in the user's, and ask what changes inside it.
"You proposed a reporting module. Reporting is something the system does. What changes in it: the formats, the data it reads, or who receives the reports?"

An entity is not a component either.
**Order** is a set of types that `tutan-dev:domain-implementation` builds, and several components use them.

### Ask Along Two Axes

Ask about each area of the system:

- **The same customer over time.**
  What will this customer or user want differently next year?
- **Different customers at the same time.**
  Freeze time.
  What differs right now between customers, deployments, platforms or markets?

A requirement often names a solution instead of the need.
"Email the customer when the order ships" names email.
The need is to tell the customer, and the volatility is how customers are told.
Keep asking what else could meet the need, until one more step would lose the meaning.

### Ask for Evidence

Everything could change, so "it could change" is not evidence.
Each boundary costs a contract, a conversion and a seam to test, so pay for one only where a reason exists:

- The user states a plan, or a request is waiting.
- A second case exists today, such as two payment providers or two platforms.
- The history shows it: the same area changed again and again for unrelated features.
- A third party controls it: a vendor, a platform, a regulator or another team.

Write the evidence next to each volatility.
A volatility you suspect and cannot support is a question for the user, not a component.
Load `tutan-dev:domain-discovery` to record it in `QUESTIONS.md`.

Two boundaries need no evidence, because they always pay: clients stay apart from the core, and every resource stays behind resource access.
The real work is in the middle: which workflows group together, which decisions get a component of their own, and which verbs each resource access offers.

A list of thirty volatilities is a list of variations.
Most systems have a handful.

## Place Each Component in a Layer

| Layer | Löwy's name | Holds | Absorbs change in | Built with |
|---|---|---|---|---|
| Clients | Clients | Screens, CLIs, HTTP endpoints, jobs, listeners, agent tools, a program's mods | Who uses the system, and how they reach it | `tutan-dev:client-implementation`, and `tutan-dev:liquid-software` for a program that people and agents operate over time |
| Workflows | Managers | A family of related workflows, one per command | The sequence of steps | `tutan-dev:domain-implementation` |
| Decisions | Engines | The pure rules of one business activity, such as pricing or matching | How an activity is done | `tutan-dev:domain-implementation` |
| Resource access | ResourceAccess | Atomic business verbs over one resource | How and where state is read and written | `tutan-dev:resource-access` |
| Resources | Resources | Databases, files, third-party services, devices, another system's queues | Little: they change slowest | - |
| Utilities | Utilities | Logging, authentication, message transport, hosting | Infrastructure that any system needs | `tutan-dev:utilities` |

Workflows and decisions together are the core.

- Change falls from the top layer to the bottom one, and reuse grows the same way.
  Clients change most and resources least.
  Make the components that many others depend on the ones that change least.
- Group workflows into one module when they share decisions and resources and change for the same reasons.
  A shared workflow lives in the module of the workflows that use it.
  When workflows in two modules need it, merge the modules, or ask which volatility the shared workflow holds.
- A pure step stays inside its workflow module.
  It becomes a decision component only when its rules change apart from the workflows that use it, or when workflows in two modules need the same activity.
  A workflow calls a decision directly, and takes it as a parameter only when the decision is picked at run time, such as pricing per kind of customer.
- Name a component after what it holds, in glossary words: a workflow module after its family of workflows (`Sales`, `Membership`), a decision after its activity (`Pricing`, `Matching`), a resource access after its data (`Payments`, `Orders`).
  A workflow module named after one feature or activity, such as `Reporting` or `Invoicing`, is a sign of functional decomposition.
  A decision named after an entity, such as `Customer`, is a sign of domain decomposition.
  Follow the project's naming conventions.
  When it has none, Löwy's suffixes `Manager`, `Engine` and `Access` make the layer visible in the name.
- Put the layer in every module's path: a folder per layer, such as `src/workflows/sales`, or the layer's suffix in the module's folder name when the project already uses suffixes.
  An agent sees the path before it writes a line, so the path tells it which calls the module may make.
- A bounded context holds its own workflow modules, decisions and resource access.
  It reaches another context only through commands, queries and events.

Layers are modules first.
A process, a service or a deployable unit is a separate decision, with an ADR when it is hard to reverse.
A small program with one client and one database still keeps clients, the core, resource access and utilities apart, as folders or namespaces in one build.
Decision components and more workflow modules come with evidence.

A program that people and agents operate over time, such as a desktop app, an editor or a developer tool, keeps these layers and adds the shape of `tutan-dev:liquid-software`: its mods are clients, its kernel holds the dispatcher, and every change of state is a command in one catalog.
Load that skill beside this one for such a program.

## Keep the Calls Flowing Down

- A client sends one command per intent, and never calls a decision, a resource access or a resource.
  When a client needs two commands for one intent, a workflow is missing.
- A client reads through a query.
  A workflow module answers it through resource access, with no rules and no events.
  The module lists its queries in `ARCHITECTURE.md`, because `WORKFLOWS.md` lists changes only.
- A workflow calls decisions and resource access.
  It uses a shared workflow as a step.
  It never calls another command's workflow: to start one, it emits an event, and a listener turns the event into the next command.
- A decision takes what was read as parameters and returns values.
  It never calls resource access, another decision component or a workflow.
- A resource access never calls another resource access.
  A verb that needs two resources owns both.
- Nothing calls up.
  When the core needs a person's answer, the workflow ends in an outcome that asks, and the client sends the answer as the next command.
- Only workflows produce events, because only a workflow knows that a change happened and that it matters.
  A workflow returns its events as values.
  The dispatcher delivers them, or a resource access verb stores them with the state when the two must not diverge.
  Clients, decisions, resource access and resources never produce the system's events.
- Only clients listen for events.
  A listener is a client that turns an event into a command, so work that an event starts still enters through a workflow.
- Any layer may call a utility, and a utility calls nothing in the layers.
  The system's own commands and events travel over the transport utility.
  A queue or a store that another system shares with yours is a resource.

When a workflow needs a hop that these rules forbid, the split is usually wrong, not the rule.
Break a rule only on purpose: list it under **Deviations** in `ARCHITECTURE.md` with its reason, and write an ADR when it meets the ADR bar of `tutan-dev:domain-discovery`.
A rule that the code breaks in many places is not approved by how often it is broken.

## Make a Check Refuse Every Forbidden Call

A call rule that lives only in `ARCHITECTURE.md` holds only while every agent reads the file and follows it.
Back the call rules with a check that refuses a forbidden call, and run the same check locally and in CI.
Use the strongest check the stack offers:

1. **The compiler.**
   Put each layer, or each component, in a build unit of its own, and let it reference only what the call rules allow: a project in .NET, an assembly definition in Unity, a crate in Rust, a package in a language that has them.
   A forbidden call then fails to compile.
2. **A dependency test.**
   Where the layers share one build unit, a test reads the imports and refuses every import that the call rules forbid, with a tool such as NetArchTest in .NET, ArchUnit on the JVM, dependency-cruiser in TypeScript or import-linter in Python.

The check covers type imports too.
A client that imports a type of a resource access, such as a DTO, depends on it as surely as a client that calls it.
When two layers that must not call each other need the same type, move the type to the domain types that `tutan-dev:domain-implementation` builds, never into either layer.

Make each refusal name the allowed route, not only the broken rule:

```text
Web Shop (src/clients/web) must not import Orders Access (src/access/orders), not even its types.
Send the Place Order command, or read through the Sales query Find Order.
```

The check's exceptions are the lines under **Deviations** in `ARCHITECTURE.md`, each by name, and nothing else, so the two lists cannot drift apart.
Before you rely on the check, add a forbidden import in a scratch change and see the check refuse it.
In a codebase that already breaks a call rule in many places, fail only when a change adds a forbidden import, and remove the old ones one boundary at a time.

A constraint that holds for a kind of file, not for a layer, can live in the file name the same way, with a check that reads the name: `*.hot.ts` for code that runs every tick and must not allocate.

## Prove the Split

Run both tests before you write code, and again when a volatility or a core workflow changes.

1. **Trace each core workflow.**
   The core workflows are the few that are the reason the system exists, not the CRUD around them.
   Write each one as a chain: the client sends the command, the workflow calls decisions and resource access, resource access reaches the resources, and the dispatcher delivers the events the workflow returned to their listeners.
   Every hop must follow the call rules.
2. **Simulate each volatility.**
   State the change as a sentence, such as "customers can now pay by invoice", and list every component that changes.
   One component, plus the composition root and the clients that show the new option, means the volatility is held.
   Two components in the core mean that a feature boundary is hiding in the split.

A new case of a held volatility lands in the component that holds it.
Any other changed requirement, such as a new step or a new order of steps, lands in a workflow, and leaves decisions, resource access and resources alone.
A workflow should cost thought and an estimate to rewrite, not fear.
A workflow that is expensive to change does the work of a decision or a resource access.
A workflow that only forwards calls holds no volatility, and its module should not exist.

## Record the Map in ARCHITECTURE.md

Write `ARCHITECTURE.md` at the repository root, in the format of [references/architecture-format.md](references/architecture-format.md).
It is the map a later reader opens to find where a change lands, and where new code goes.
A liquid program adds the sections of `tutan-dev:liquid-software` to the same file.

- Write a volatility, a component or a deviation once the user has confirmed it, not before.
  When nobody can answer, as in an unattended run, write your best choice, and record it in `QUESTIONS.md`, marked `Assumed:`.
- Show the user the volatilities and the components before you write code.
  They are the contract that every workflow, client and adapter depends on.
- Give a boundary an ADR when it meets the bar of `tutan-dev:domain-discovery`: hard to reverse, surprising without context, and a real trade-off.
- Name the check that holds the call rules under **Enforcement**, and list each rule that no check holds yet.

## In an Existing Codebase

Look for these signals, and record each one with `file:line` or a commit:

- **One change, many places.**
  The commits of unrelated features touch the same set of files.
  `git log --name-only` shows which files change together, and a volatility is spread over them.
- **A module per feature or per entity**, each with its own storage code and its own copy of the rules.
- **A client that decides or sequences**: rules, totals or several calls in a row in a screen, a controller or a job.
- **A resource in the core**: SQL, HTTP, ORM or SDK types in the signature of a workflow or a decision.
- **A junk drawer**: a `Utils`, `Helpers` or `Common` module that holds domain code.

One signal is a question for the user, not a verdict.
Move one boundary at a time, behind tests that pin the behavior, the way `tutan-dev:domain-implementation` moves code to new types.
