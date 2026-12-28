# Hold and share hooks

The `Hold and share hooks` section shows the hooks of `@osechi/primitives` that repeat a callback while something is held, the hook that sends messages between tabs, and the functions that write and remove a stored value without a hook. The same examples are the stories under `Hooks/Hold and share` in Storybook.

## Sub-features

- `hold-and-share-hooks-hold-repeat`: `createHoldRepeat`, a glass that fills from one call, faster and faster, until its callback or a button stops it.
- `hold-and-share-hooks-hold-repeat-handlers`: `createHoldRepeatHandlers`, a quantity that changes while a button is held by the pointer, Enter or Space.
- `hold-and-share-hooks-broadcast-channel`: `createBroadcastChannel`, two people on a channel, one of whom moves to another one, and a close.
- `hold-and-share-hooks-stored-values`: `writeLocalStorageValue`, `removeLocalStorageValue`, `writeSessionStorageValue` and `removeSessionStorageValue`, each next to a hook that follows the same key.

## How to get to it (user POV)

- Read the section under the heading `Hold and share hooks` on the playground root page `/`. Each example is a group named after its hook or functions.
- Open `Hooks/Hold and share` in Storybook and pick a hook.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

Each drive isolates the section with `focusOn`, finds its example by its name, and captions the state before and after.

- **createHoldRepeat.** `apps/playground/tests/hold-and-share-hooks.e2e.ts` drives "createHoldRepeat runs again and again from one call until its callback or a stop ends it".
- **createHoldRepeatHandlers.** `apps/playground/tests/hold-and-share-hooks.e2e.ts` drives "createHoldRepeatHandlers changes a quantity while a button is held by the mouse or a key, and by one alone without an interval".
- **createBroadcastChannel.** `apps/playground/tests/hold-and-share-hooks.e2e.ts` drives "createBroadcastChannel brings a message to the others on its channel, not to one on another channel or closed".
- **Stored values.** `apps/playground/tests/hold-and-share-hooks.e2e.ts` drives the functions of each storage: what they store, and what a hook that follows the key shows.

## Gotchas

- The two people of the channel example are on one page. `packages/primitives/tests/create-broadcast-channel.browser.test.ts` sends a message from another document.
- A hold repeats on the browser's own timers, so a drive waits for a value and never for a time.
