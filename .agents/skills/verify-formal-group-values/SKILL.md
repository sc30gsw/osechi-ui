---
name: verify-formal-group-values
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/group-values-states.ts, the values one Checkbox.Group or Switch.Group holds as its app writes, takes or refuses them, its user presses a Checkbox, a Checkbox.Card or a Switch in it, and its limit, readOnly and disabled change, and replays every step of the model's state graph against the built group in the browser. Use when a change edits Checkbox, Checkbox.Group, Checkbox.Card, Switch, Switch.Group, packages/core/src/CheckboxGroup.tsx, packages/core/src/CheckboxCard.tsx, packages/core/src/Checkbox.tsx, packages/core/src/SwitchGroup.tsx, packages/core/src/Switch.tsx, packages/core/src/menu-checkbox-group.tsx, packages/core/src/group-field.tsx, packages/core/src/group-items.tsx, packages/core/src/inline-field.tsx, packages/core/src/group-values.ts, packages/core/src/checkbox-context.ts, packages/core/src/switch-context.ts, packages/core/src/group-values-states.ts, packages/core/src/held-checked.ts, packages/core/src/asked-value.ts, formal/group-values or packages/core/tests/group-values-model.browser.test.tsx, or gives the kernel to another group of controls.
---

# Verify formal group values

## The promise

A group holds a list of values, its app's while the app gives one and its own otherwise. A press adds the value of the control at the end or takes it out, and changes nothing else. A full group takes no other value and still gives up one it has, a read-only group keeps its values, and a `Checkbox` of a disabled group cannot be pressed. A `Checkbox` shows the value of its group again after every press, also one that the app refuses.

When this breaks, a form sends values that no box shows, or a box shows a tick that the app does not hold.

`formal/group-values/GroupValues.tla.ts` is the model of that behaviour: the group's own values, the app's, the rule in force, whether the box is ticked, and whether it owes a look at the values. Its steps call the kernel in `packages/core/src/group-values-states.ts`. So tla-ts checks the model's rules on the code that ships. `packages/core/tests/group-values-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a built `Checkbox.Group` of a box and a card, and on a built `Switch.Group` of two switches, and reads both controls, the hidden input and what is disabled. A disabled group locks a `Switch` where it leaves a `Checkbox.Card` to its own `disabled`, so the replay on the switches leaves out the presses of the second control there.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/group-values-states.ts`: `isLocked`, `valuesAfter` | The pure kernel: which control a group locks, and its values after a press. It names no component, so another group of controls that holds several values can call it. |
| `packages/core/src/group-values.ts`: `createGroupValues` | It calls the kernel with the rules of its group, and holds the values while the app gives none. Only the browser replay covers it. |
| `packages/core/src/CheckboxGroup.tsx`: `CheckboxGroup`, `packages/core/src/SwitchGroup.tsx`: `SwitchGroup` | Each gives its values to its controls, and writes the hidden input. Only the browser replay covers it. |
| `packages/core/src/Checkbox.tsx`, `packages/core/src/CheckboxCard.tsx`, `packages/core/src/Switch.tsx`, `packages/core/src/inline-field.tsx` | A box, a card and a switch in a group: what each shows, and that a box and a switch are disabled while their group locks them. |
| `packages/core/src/checkbox-context.ts`, `packages/core/src/switch-context.ts`, `packages/core/src/group-field.tsx`, `packages/core/src/group-items.tsx` | How a control reaches the group, and the element that holds them. |
| `packages/core/src/menu-checkbox-group.tsx`: `MenuCheckboxGroup` | It calls the kernel with no limit and no lock. The replay leaves it out: `packages/core/tests/menu-checks.browser.test.tsx` presses its items. |
| `packages/core/src/held-checked.ts`: `createHeldChecked` | The look a box takes after a press. |
| `packages/core/src/asked-value.ts`: `createAskedValue` | The values the next press starts from, once the page has updated after the one before it. |
| `packages/core/src/shown-value.ts`: `createShownValue` | It holds the values while the app gives none, and shows a press of the user before the load that `onChange` starts. The replay presses by script, so `packages/core/tests/shown-value.browser.test.tsx` covers a trusted press. |
| `formal/group-values` | The model `GroupValues.tla.ts`, its chart setup `GroupValues.chart.ts` and its view `GroupValues.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/group-values-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-group-values
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/group-values/GroupValues.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break that tla-ts reports is a rule of the model: when it is an invariant, a rule over one state, read its path with the statechart of the `tla` skill. The chart reports no other rule: read its path in the checker's output. A break of the browser replay names the steps to take on the page: take them by hand before you call the model wrong.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two controls with a value each, a limit of one, and one rule in force at a time.
- A look is one step. In the code it is a task of its own after a `change` event, so that every listener of the event reads the new state first.

## What this does not check

- A `Menu.CheckboxItem` on the page: only the kernel it presses through is checked.
- A press by a real pointer or key. The replay presses from a script, because a real press returns only after the look, and the model takes steps between the two. `packages/core/tests/checkbox.browser.test.tsx` presses with both.
- A form reset, a `Checkbox` in no group, values of a number or a boolean, `defaultValue` that changes and values that arrive late, which the `Checkbox` entries of `verify-component-spec` and the same browser test check.
- A press while the app's update loads, and two presses before the page updates. The app of the model answers at once, and the browser replay updates the page after every step. The same browser test does both.
- A limit and `readOnly` or `disabled` at once.
