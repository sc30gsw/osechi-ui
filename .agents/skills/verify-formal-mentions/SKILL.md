---
name: verify-formal-mentions
description: Model-checks with tla-ts, on two models in TypeScript that call the kernels in packages/core/src/mention-text.ts and packages/core/src/mentions-states.ts, what the text, the caret and the list of one Mentions are as its user types, erases, moves the caret, chooses a name, presses Escape and leaves, for an app that takes the edits and one that refuses them, and which texts undo and redo go through as the user types in runs, chooses and the app writes, and replays every step of each model's state graph against the built Mentions in the browser project. Use when a change edits Mentions, packages/core/src/mention-text.ts, packages/core/src/mentions-states.ts, packages/core/src/create-mentions-value.ts, packages/core/src/mentions-field.tsx, formal/mentions, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal mentions

## The promise

A mention is one piece of the text. An edit that touches a part of it takes it away whole and leaves the rest of the text alone. The caret then stands after what the edit put. An edit that the app refuses changes neither the text nor the caret.

The list is open only while the caret follows a trigger that starts a word, and what stands between them finds a name, or a message stands in its place. Escape, a choice and leaving the field shut it until the user types, moves the caret or clicks the field.

Undo shows the text from before the last edit, and redo shows it again. A run of letters is one step. An edit after an undo drops the texts that were ahead.

`formal/mentions/MentionsTyping.tla.ts` and `formal/mentions/MentionsHistory.tla.ts` are the models of that behaviour. Their steps call the kernels in `packages/core/src/mention-text.ts` and `packages/core/src/mentions-states.ts`, which `Mentions` calls too, so tla-ts checks the rules on the code that ships. `packages/core/tests/mentions-model.browser.test.tsx` ties both to the built `Mentions`: it takes every step from every state in the browser. For the typing it compares the text, the caret, the value and whether the list is open, and for the history the text.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/mention-text.ts` | The pure kernel that reads the mentions in a value, finds what an edit changed, puts a text in place of another and finds the trigger before the caret. |
| `packages/core/src/mentions-states.ts` | The pure kernel of undo and redo. |
| `packages/core/src/create-mentions-value.ts`: `createMentionsValue`, `packages/core/src/mentions-field.tsx`: `MentionsField` | How an event of the field becomes a step, and how the text and the caret are put back. Only the browser replay covers them. |
| `formal/mentions` | The two models, their chart setups and their views. |
| `scripts/check-model.ts` | The command that checks each rule, and that a model reaches the starts, the states and the steps its `.chart.ts` gives: 750 states and 4,536 steps for the typing, 474 states and 3,198 steps for the history. |
| `packages/core/tests/mentions-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of both graphs. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-mentions
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts` with the path of the model too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- A text of three pieces, each a space, the trigger, a letter or the one mention, stands for every text.
- Three texts and four kept ones stand for every history. The 100 texts that a history keeps at most are not modelled.
- A letter typed within 400 milliseconds of the last one belongs to its run. The replay moves the clock by hand.

## What this does not check

- A selection of more than a caret, a paste, a cut, an input method, several triggers, a trigger of several letters and a function that gives the names later. `packages/core/tests/mentions.browser.test.tsx` and the component spec hold them.
- The caret after an undo and a redo.
- The messages that stand in the list while names load, when none matches and when the function fails. The story and the playground's tests show them.
- Which option of the list is marked, which `verify-formal-combobox` checks.
