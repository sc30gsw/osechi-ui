# Modal that loads

A user opens the `Member` modal and presses `Load history`, which gives the modal its title and starts an 8 second load in its content. The user can close the modal while the load runs.

## Sub-features

- `modal-loading-close` closes at once by its Close button while the load runs, and tells the app.
- `modal-loading-escape` closes at once on Escape while the load runs, and tells the app.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Modal that loads` section.
- Press `Open member`, press `Load history`, then press Close or Escape.
- Read the paragraph that starts `The app records the member as`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/modal-loading.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Close each way during the load.** `modal-loading.e2e.ts` drives "closes at once by its Close button and by Escape while the load that gives it a title runs".

## Gotchas

- The title and the loaded text appear together, when the load ends. Until then the dialog keeps its first text and the name `Member`.
