# NativeSelect

A `NativeSelect` is the browser's own `select` in an `Input`, with options from `data` or as children.

## Sub-features

- `native-select-live`: a select whose value the app holds, with a group of options and a disabled one. Each switch changes one prop of it, and `Refuse the choice` makes the app keep its value.
- `native-select-first-choices`: selects with a `defaultValue`, one of them with `multiple` and one with options as children, in a form with a reset button.
- `native-select-agent`: an agent of UI SDK chooses an option by its value, sees a choice the app refuses go back, and cannot choose a disabled option.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `NativeSelect` section below the textareas.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/native-select.e2e.ts` drives "a choice reaches the app and stays only when the app takes it, and each setting changes the select".
- **First choices and reset.** `apps/playground/tests/native-select.e2e.ts` drives "the first choices come from the server, a form reset brings them back, and a disabled option cannot be chosen".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to choose in `Delivery city` and `Cities to visit`. `apps/playground/tests/dev/agent-choices.e2e.ts` drives "chooses an option by its value, is told of a choice the app refuses, and cannot choose a disabled one".

## Gotchas

- The list the browser opens is drawn outside the page, so no drive and no recording shows it.
