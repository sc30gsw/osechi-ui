---
name: verify-formal-radio-group
description: Model-checks with tla-ts, on two models in TypeScript that call the kernels in packages/core/src/radio-group-states.ts and packages/core/src/roving-step.ts, the value one Radio.Group holds as its app writes, takes or refuses it, its user presses a Radio or a Radio.Card in it, and its readOnly and disabled change, and which card of a group Tab reaches and an arrow key chooses while cards are disabled and enabled, and replays every step of each model's state graph against the built group in the browser. Use when a change edits Radio, Radio.Group, Radio.Card, packages/core/src/Radio.tsx, packages/core/src/RadioGroup.tsx, packages/core/src/RadioCard.tsx, packages/core/src/radio-group.ts, packages/core/src/radio-group-states.ts, packages/core/src/radio-arrows.ts, packages/core/src/step-over-disabled.ts, packages/core/src/radio-shown-again.ts, packages/core/src/radios-named-alike.ts, packages/core/src/radio-context.ts, packages/core/src/held-checked.ts, packages/core/src/group-field.tsx, packages/core/src/group-items.tsx, packages/core/src/inline-field.tsx, formal/radio-group or packages/core/tests/radio-group-model.browser.test.tsx.
---

# Verify formal radio group

## The promise

A group holds one value, its app's while the app gives one and its own otherwise. A press makes the value of the control pressed the group's, a read-only group keeps its value, and a `Radio` of a disabled group cannot be pressed. The browser takes the choice from one radio when another is pressed, so after every press each `Radio` shows the value of its group again, also when the app refuses.

`Radio.Card`s of one group are one tab stop. Tab reaches the chosen card, or the first enabled one. An arrow key moves the focus to the next enabled card, round the ends, and asks for its value.

When this breaks, a group shows no choice while its app holds one, a form sends a value that nobody sees, or a keyboard user cannot reach the cards.

`formal/radio-group/RadioGroup.tla.ts` is the model of the value: the group's own, the app's, the rule in force, the radio the browser shows as chosen, and whether the radios owe a look at the value. `formal/radio-group/RadioCards.tla.ts` is the one of the cards: the value, which cards are disabled, and the focus. Their steps call the kernels in `packages/core/src/radio-group-states.ts` and `packages/core/src/roving-step.ts`. So tla-ts checks the models' rules on the code that ships. `packages/core/tests/radio-group-model.browser.test.tsx` takes every step from every state on the built `Radio.Group`.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/radio-group-states.ts`: `valueAsked`, `tabStopOf` | The pure kernel: the value a press asks for, and the card Tab reaches. |
| `packages/core/src/roving-step.ts`: `stepPastDisabled` | The card an arrow key moves to. `verify-formal-tabs` and `verify-formal-accordion` check the rest of it. |
| `packages/core/src/radio-group.ts`: `createRadioGroup` | It calls the kernel, holds the value while the app gives none, and knows the cards of the group. Only the browser replay covers it. |
| `packages/core/src/RadioGroup.tsx`, `packages/core/src/group-field.tsx`, `packages/core/src/Radio.tsx`, `packages/core/src/inline-field.tsx`, `packages/core/src/RadioCard.tsx` | What each radio and card shows, and what is disabled. |
| `packages/core/src/radio-arrows.ts`: `chooseByArrow` | It moves the focus and presses the card. |
| `packages/core/src/step-over-disabled.ts`: `isShown` | Which cards can take the focus. `packages/core/tests/radio.browser.test.tsx` covers it. |
| `packages/core/src/radio-shown-again.ts`, `packages/core/src/radios-named-alike.ts`, `packages/core/src/held-checked.ts` | The look that every radio of one name takes after a press on one of them. |
| `packages/core/src/radio-context.ts`, `packages/core/src/group-items.tsx` | How a radio and a card reach the group, and the element that holds them. |
| `formal/radio-group` | Each model with its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that each model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/radio-group-model.browser.test.tsx` | The browser replay: every step of each graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-radio-group
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/radio-group/RadioGroup.tla.ts` and `node scripts/check-model-guards.ts formal/radio-group/RadioCards.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break that tla-ts reports is a rule of the model: when it is an invariant, a rule over one state, read its path with the statechart of the `tla` skill. The chart reports no other rule: read that path in the checker's output. A break of the browser replay names the steps to take on the page: take them by hand before you call the model wrong.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two radios and one card in the first model, three cards in the second, and one rule in force at a time.
- The tab stop moves in a microtask after the cards change, before the page is drawn again, and the browser replay reads the cards after it. After a resize it moves in a later frame.
- A look is one step. In the code it is a task of its own after a `change` event, so that every listener of the event reads the new state first.

## What this does not check

- A press by a real pointer or key. The replay presses from a script, because a real press returns only after the look, and the model takes steps between the two. `packages/core/tests/radio.browser.test.tsx` presses with both.
- Left and Right, right to left, a key with a modifier, cards that come and go, cards that change places, cards with a name of their own and cards that are hidden, inert or in a disabled `<fieldset>`, which the same browser test checks.
- The arrow keys between `Radio`s. The browser moves between radios of one name itself.
- A form reset, radios in no group, values of a number, and values that arrive late, which the `Radio` entries of `verify-component-spec` and the same browser test check.
