# Page and input hooks

The `Page and input hooks` section shows one example for each hook that listens to the page, the keyboard or a change of the DOM, and `createEnv` of `@osechi/core`. The same examples are the stories under `Hooks/Page and input` in Storybook.

## Sub-features

- `page-input-hooks-hotkeys`: `createHotkeys`, shortcuts for the whole page, by character and by physical key, and one of a single field.
- `page-input-hooks-window-event`: `createWindowEvent`, the last key or the last press anywhere on the page.
- `page-input-hooks-document-visibility`: `createDocumentVisibility`, whether the page is visible, and what it was before.
- `page-input-hooks-page-leave`: `createPageLeave`, how often the pointer left the page.
- `page-input-hooks-text-selection`: `createTextSelection`, the text that is selected on the page.
- `page-input-hooks-mutation-observer`: `createMutationObserver`, a count of the changes of a list, and of its names when asked.
- `page-input-hooks-mutation-observer-target`: `createMutationObserverTarget`, the last change of the lamp that it watches.
- `page-input-hooks-env`: `createEnv`, the environment that the nearest `OsechiProvider` sets.

## How to get to it (user POV)

- Read the section under the heading `Page and input hooks` on the playground root page `/`. Each example is a group named after its hook.
- Open `Hooks/Page and input` in Storybook and pick a hook.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

Each drive isolates the section with `focusOn`, finds its example by the hook's name, and captions the state before and after.

- **createHotkeys.** `apps/playground/tests/page-input-hooks.e2e.ts` drives "createHotkeys runs a shortcut from anywhere on the page, and from a field only when asked".
- **createWindowEvent.** `apps/playground/tests/page-input-hooks.e2e.ts` drives "createWindowEvent hears keys anywhere on the page, then presses once the event changes".
- **createDocumentVisibility.** `apps/playground/tests/page-input-hooks.e2e.ts` drives "createDocumentVisibility tells when the page is hidden and shown again".
- **createPageLeave.** `apps/playground/tests/page-input-hooks.e2e.ts` drives "createPageLeave counts each time the pointer leaves the page".
- **createTextSelection.** `apps/playground/tests/page-input-hooks.e2e.ts` drives "createTextSelection tells the text that is selected on the page".
- **createMutationObserver.** `apps/playground/tests/page-input-hooks.e2e.ts` drives "createMutationObserver sees a new item in a list, and a new name when asked".
- **createMutationObserverTarget.** `apps/playground/tests/page-input-hooks.e2e.ts` drives "createMutationObserverTarget sees a change of the lamp it watches, and moves to another".
- **createEnv.** `apps/playground/tests/page-input-hooks.e2e.ts` drives "createEnv tells the environment that the nearest provider sets".

## Gotchas

- The stories have no play function. This drive is what presses the keys and buttons, and the story run holds the first render, accessibility and Solid's diagnostics.
- The browsers of the drive never hide a page or lose the pointer. The drive sends `visibilitychange` and `mouseleave` itself.
- A checkbox is an `INPUT`, so `createHotkeys` ignores a key pressed on one. The switch of its example is a button for that reason.
