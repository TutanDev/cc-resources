# QUESTIONS.md Format

## Structure

```md
# Open Questions: {Context Name}

Last ID: Q7

- **Q3**: What is the largest **Kilogram Quantity** an **Order Line** can carry?
  Blocks: Place Order, data shape Kilogram Quantity.
  Ask: the warehouse team.

- **Q6**: Is express delivery its own workflow, or a choice inside Place Order?
  Blocks: Place Order, Steps.
  Ask: the sales lead.
```

## Rules

- One entry per question, with:
  - an ID, `Q` and a number, never reused;
  - the question, using glossary terms in bold;
  - **Blocks**: the workflow, rule, step, shape or component that cannot be finished without the answer;
  - **Ask**: who can answer, when the user said so.
- Write the ID where the question blocks, in `WORKFLOWS.md` or in an ADR draft: `decimal from 0.05 to ? (Q3)`.
- Raise `Last ID` with each new question.
  Read it before adding one, so a deleted question's number is never handed out again.
- Record a conflict between two people or two documents as a question that names both positions.
- Record an assumption the user wants to build on as a question too, with `Assumed:` and the assumption.
  It stays open until the user confirms it.

## When a Question Is Answered

1. Write the answer where it belongs: a term in `GLOSSARY.md`, a rule or a shape in `WORKFLOWS.md`, or a decision in an ADR.
2. Replace every reference to the ID with the answer.
3. Delete the entry.
   Git keeps its history.
4. Tell the user which code the answer affects, when the docs have already been built into code.
   A new constraint is a change to a type.
