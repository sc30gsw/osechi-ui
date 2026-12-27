# Value and state hooks

The `Value and state hooks` section shows one example for each hook of `@osechi/primitives` that holds a value. The same examples are the stories under `Hooks/Value and state` in Storybook.

## Sub-features

- `value-hooks-counter`: `createCounter`, a count that moves by its step, one or three, between 0 and 10.
- `value-hooks-toggle`: `createToggle`, a size that goes round its options, one chosen by name, and a button that is on or off.
- `value-hooks-input-state`: `createInputState`, one handler for a text field, a checkbox, a value and an updater.
- `value-hooks-previous`: `createPrevious`, the text from before the last change.
- `value-hooks-validated-state`: `createValidatedState`, an address, whether it is valid, and the last one that was.
- `value-hooks-state-history`: `createStateHistory`, a value with back, back two and forward, and its history.
- `value-hooks-set-state`: `createSetState`, an object that takes some of its keys.
- `value-hooks-list-state`: `createListState`, each command of a list, on a shopping list.
- `value-hooks-set`: `createSet`, tags that hold no duplicate, and the ones another set shares.
- `value-hooks-map`: `createMap`, votes for each dish.
- `value-hooks-queue`: `createQueue`, messages shown up to a limit, and the ones that wait.
- `value-hooks-uncontrolled`: `createUncontrolled`, stars that the component holds until the app does.

## How to get to it (user POV)

- Read the section under the heading `Value and state hooks` on the playground root page `/`. Each example is a group named after its hook.
- Open `Hooks/Value and state` in Storybook and pick a hook.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

Each drive isolates the section with `focusOn`, finds its example by the hook's name, and captions the state before and after.

- **createCounter.** `apps/playground/tests/value-hooks.e2e.ts` drives "createCounter moves a count by its step, keeps it between its bounds and resets it".
- **createToggle.** `apps/playground/tests/value-hooks.e2e.ts` drives "createToggle goes round its options, takes one by name and is on or off without options".
- **createInputState.** `apps/playground/tests/value-hooks.e2e.ts` drives "createInputState takes the event of a text field and of a checkbox, a value and an updater".
- **createPrevious.** `apps/playground/tests/value-hooks.e2e.ts` drives "createPrevious holds the text from before the last change".
- **createValidatedState.** `apps/playground/tests/value-hooks.e2e.ts` drives "createValidatedState keeps the last valid address while a wrong one is typed".
- **createStateHistory.** `apps/playground/tests/value-hooks.e2e.ts` drives "createStateHistory goes back and forward, and drops what was ahead when a value is set".
- **createSetState.** `apps/playground/tests/value-hooks.e2e.ts` drives "createSetState changes the keys it is given and keeps the others".
- **createListState.** `apps/playground/tests/value-hooks.e2e.ts` drives "createListState adds, moves, changes and drops the items of a list".
- **createSet.** `apps/playground/tests/value-hooks.e2e.ts` drives "createSet adds a new tag, refuses one it holds and tells which ones another set shares".
- **createMap.** `apps/playground/tests/value-hooks.e2e.ts` drives "createMap changes, adds and takes off the value of a key".
- **createQueue.** `apps/playground/tests/value-hooks.e2e.ts` drives "createQueue shows as many messages as its limit and moves the waiting ones up".
- **createUncontrolled.** `apps/playground/tests/value-hooks.e2e.ts` drives "createUncontrolled lets the component hold a value until the app holds it, and gives it back".

## Gotchas

- The stories have no play function. This drive is what presses the buttons, and the story run holds the first render, accessibility and Solid's diagnostics.
- `verify-primitives` holds each hook on the server and for generated sequences. This drive proves that a user can reach each one.
