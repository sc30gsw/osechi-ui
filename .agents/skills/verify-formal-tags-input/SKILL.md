---
name: verify-formal-tags-input
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/tags-input-states.ts, which tags one TagsInput holds and in what order, what its field shows and whether it is open as its user types, ends a tag with a comma or Enter, pastes over the text, chooses an option, takes tags out by their pill or Backspace, clears, presses Escape and leaves it, with allowDuplicates and acceptValueOnBlur on and off and an app that takes, refuses or writes the tags, and replays every step of the model's state graph against the built TagsInput in the browser project. Use when a change edits TagsInput, createTagsInput, packages/core/src/tags-input-states.ts, packages/core/src/pills-control.tsx, packages/core/src/option-field.tsx, formal/tags-input, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal tags input

## The promise

A `TagsInput` adds a tag at the end when `isValidTag` lets it in, there is room, and it is new or `allowDuplicates` is on. It tells the app what became of each tag. A tag that is refused or finds no room stays in the field as text. A text with a comma in it becomes one tag for each part, and no letter is lost. An app that refuses a change keeps its tags.

`formal/tags-input/TagsInput.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/tags-input-states.ts`, which `TagsInput` calls too, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/tags-input-model.browser.test.tsx` ties the model to the built `TagsInput`: it takes every step from every state in the browser, and compares the pills, the values the form sends, the text, the text the app was told and whether the list is open.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/tags-input-states.ts` | The pure kernel: the parts of a text, what becomes of each tag, and the text that stays in the field. |
| `packages/core/src/create-tags-input.ts`: `createTagsInput`, `packages/core/src/create-held.ts`: `createHeld` | The store that holds the tags and the text, which the browser replay drives through `TagsInput`. |
| `packages/core/src/TagsInput.tsx`: `TagsInput`, `packages/core/src/pills-control.tsx`: `PillsControl`, `packages/core/src/option-field.tsx`: `createOptionField` | How a press, a key, a paste, an edit and a blur become steps. |
| `formal/tags-input` | The model `TagsInput.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives, 840 states and 13,864 steps. |
| `packages/core/tests/tags-input-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 8 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-tags-input
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/tags-input/TagsInput.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Only the tags that the rules let in are added, at the end and in the order of the text.
- Each tag is told as added, there already, over `maxTags` or refused, and never as two of them.
- A split leaves no comma and no space around a tag, and loses no letter.
- The refused tags of a split stay in the field, and the others leave it.
- A refused tag that the user mends beside another one is split only once the user ends it.
- Only the app holds more tags than `maxTags`.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The tags `a`, `A` and `b` stand for every tag, `?` for every tag that `isValidTag` refuses, and two for every `maxTags`.

## What this does not check

- Which option the arrow keys select, which `verify-formal-combobox` checks.
- A composition, a paste in the middle of a text, `isDuplicate`, other `splitChars` and tags that move. `packages/core/tests/tags-input.browser.test.tsx` and the component spec hold them.
