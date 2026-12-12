---
name: verify-formal-input-states
description: Model-checks with TLC, on a hand-written TLA+ model, which Input under an Input.Wrapper holds the wrapper's field as Inputs mount and unmount, and the wiring and look the input family renders for every combination of required, withAsterisk, withAria, the label element, error, success and withErrorStyles, and replays every step of the model's state graph against the kernel in packages/core/src/input-states.ts. Use when a change edits Input, Input.Wrapper, InputBase, TextInput, packages/core/src/input-states.ts, packages/core/src/input-wrapper-content.tsx, formal/input-states, tests/formal-differential.test.ts or tests/support/formal-successors.ts.
---

# Verify formal input states

## The promise

Under an `Input.Wrapper`, exactly one mounted Input holds the wrapper's field: the first one created that is still mounted. It keeps the field until it unmounts, and then the next mounted Input takes it. The label names that Input, and only it has the wrapper's id, `aria-describedby`, `aria-labelledby` and `aria-required`. An Input is required natively or by `aria-required`, never both. `withAria={false}` wires nothing. The description comes last in `aria-describedby`, and an error never looks successful.

`formal/input-states/InputStates.tla` is the hand-written TLA+ specification of that behaviour, for two Inputs. TLC checks every rule of `InputStates.cfg`. The model restates the kernel in `packages/core/src/input-states.ts`, which `Input.Wrapper`'s content calls to keep its mounted Inputs and to wire and style them, and `tests/formal-differential.test.ts` ties the two: from every state TLC reaches, the steps the kernel gives are the steps the model takes.

## Covered code

| Source | What this skill checks |
| --- | --- |
| `packages/core/src/input-states.ts`: `joinedBy`, `leftBy`, `fieldHolderOf`, `inputWiring`, `inputLook`, `given` | The pure kernel the wrapper and the Input call for the claim, the wiring and the look. |
| `formal/input-states` | The model `InputStates.tla` with its `.cfg`, its chart setup `InputStates.chart.ts` and its view `InputStates.view.ts`. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 1920. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-input-states
```

## What holds

- A mounted Input always holds the field, and at most one does: the first mounted.
- The holder keeps the field until it unmounts, whatever mounts after it.
- The label names the holder, and an Input that does not hold the field gets none of the wrapper's ids.
- `required` and `aria-required` are never both on one Input.
- `withAria={false}` leaves every Input without `required`, `aria-required`, `aria-labelledby` and `aria-describedby`.
- The asterisk follows `withAsterisk` when given, else the wrapper's `required`.
- The description is last in `aria-describedby`, and an Input with an error never looks successful.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Two Inputs stand for any number: the claim only compares the first mounted Input with the rest.
- Both Inputs take the same props, the label and the description are always given, and `withSuccessStyles` stays on, so the count of states stays one a reader can check by hand.
- The order an Input is created in is the order it mounts. The wrapper does not read the order of the DOM.

## What this does not check

- That the page agrees with the model in each engine. `packages/core/tests/input-claim.browser.test.tsx` and `apps/playground/tests/input.e2e.ts` drive the page.
- Visual styling and layout, which `verify-visual-spec` and `verify-component-spec` check.
