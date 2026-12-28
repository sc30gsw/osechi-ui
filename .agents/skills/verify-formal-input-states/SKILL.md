---
name: verify-formal-input-states
description: Model-checks with TLC, on a hand-written TLA+ model, which Input under an Input.Wrapper holds the wrapper's field as Inputs mount and unmount, and the wiring and look the input family renders for every combination of the wrapper's required, the Input's required, withAsterisk, withAria, the label element, the wrapper's error and success messages and the Inputs' own error, and replays every step of the model's state graph against the kernel in packages/core/src/input-states.ts. Use when a change edits Input, Input.Wrapper, InputBase, TextInput, packages/core/src/input-states.ts, packages/core/src/field-claims.ts, packages/core/src/input-wrapper-content.tsx, formal/input-states, tests/formal-differential.test.ts or tests/support/formal-successors.ts.
---

# Verify formal input states

## The promise

Under an `Input.Wrapper`, exactly one mounted Input holds the wrapper's field: the first one created that is still mounted. It keeps the field until it unmounts, and then the next mounted Input takes it. The label names that Input, and only it has the wrapper's id, `aria-describedby`, `aria-labelledby` and `aria-required`. An Input is required natively or by `aria-required`, never both, and its own `required` is always native. `withAria={false}` wires no `aria-*` attribute. An error takes the place of the success message, so `aria-describedby` never lists both. The description comes last in `aria-describedby`, and an Input's look follows its own error, never the wrapper's messages.

`formal/input-states/InputStates.tla` is the hand-written TLA+ specification of that behaviour, for two Inputs. TLC checks every rule of `InputStates.cfg`. The model restates the kernel in `packages/core/src/input-states.ts`, which `Input.Wrapper`'s content calls to keep its mounted Inputs and to wire and style them, and `tests/formal-differential.test.ts` ties the two: from every state TLC reaches, the steps the kernel gives are the steps the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/input-states.ts`: `claimStep`, `fieldHolderOf`, `holdsTheField`, `inputWiring`, `unheldInputWiring`, `wrapperMessage`, `inputLook` | The pure kernel the wrapper and the Input call: the step that adds or removes a mounted Input and says whether the holder changed, which the wrapper renders again on, whether an Input holds the field, the wiring of the holder and of any other Input, and the look. |
| `packages/core/src/field-claims.ts`: `createFieldClaims`, `packages/core/src/input-wrapper-content.tsx`: `InputWrapperContent`, `packages/core/src/Input.tsx`: `Input`, `packages/core/src/InputWrapper.tsx`: `InputWrapper`, `packages/core/src/InputBase.tsx`: `InputBase`, `packages/core/src/TextInput.tsx`: `TextInput` | The wrapper's content keeps its mounted Inputs through `claimStep` and renders the label again when it says the holder changed, and the input family renders the wiring and look the kernel gives. No check of this skill renders them: `tests/formal-kernels.test.ts` holds only that a library source imports the kernel. |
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
- `withAria={false}` leaves every Input without `aria-required`, `aria-labelledby` and `aria-describedby`.
- An Input given `required` is required natively, with `withAria` or without it.
- `aria-describedby` lists no success message beside an error.
- The asterisk follows `withAsterisk` when given, else the wrapper's `required`.
- The description is last in `aria-describedby`.
- The label names the holder through the wrapper's own decision that the holder changed, so a missed change shows as a label naming the wrong Input.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two Inputs stand for any number: the claim only compares the first mounted Input with the rest.
- Both Inputs take the same props, and the label and the description are always given, so the count of states stays one a reader can check by hand.
- The look is modelled for an Input's own error with `withErrorStyles` on. An Input's own `success`, `withSuccessStyles` and `withErrorStyles={false}` are not modelled: `inputLook` is replayed for the error and the rest look only.
- The order an Input is created in is the order it mounts. The wrapper does not read the order of the DOM.

## What this does not check

- That the page agrees with the model in each engine. `packages/core/tests/input-claim.browser.test.tsx` and `apps/playground/tests/input.e2e.ts` drive the page.
- Visual styling and layout, which `verify-visual-spec` and `verify-component-spec` check.
