# List hooks

The `List hooks` section uses `createRovingIndex`, `createSelection` and `createPagination` together: a toolbar with one tab stop, a list of invoices to tick, and the page numbers that move through them.

## Sub-features

- `list-hooks-roving` gives the toolbar one tab stop, which the arrow keys, Home and End move with focus, over a disabled button and round the ends.
- `list-hooks-disabled` moves the tab stop off a button that is disabled.
- `list-hooks-pages` shows the page numbers around the active one, with dots where two or more are left out.
- `list-hooks-selection` keeps the ticked invoices while another page is shown, and shows the box for every row as ticked, mixed or empty.

## How to get to it (user POV)

- Read the section under the heading `List hooks`, the last one on the playground root page `/`.
- Tab into the toolbar `Text style` and press the arrow keys.
- Tick invoices and press the page numbers below them.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Toolbar.** `apps/playground/tests/list-hooks.e2e.ts` drives "createRovingIndex gives the toolbar one tab stop that the arrow keys, Home and End move, over a disabled item and round the ends": the output `Tab enters at` and the focused button agree after each key.
- **Disabled button.** `apps/playground/tests/list-hooks.e2e.ts` drives "createRovingIndex moves the tab stop off an item that is disabled": with the tab stop on `Italic`, ticking `Disable Italic` moves it to `Bold`.
- **Pages.** `apps/playground/tests/list-hooks.e2e.ts` drives "createPagination shows the pages around the active one with dots, and moves by a page and to the ends": it reads the whole row of page numbers after each press.
- **Selection.** `apps/playground/tests/list-hooks.e2e.ts` drives "createSelection keeps the rows selected on one page while another is shown, and says whether every row or some row is selected".

## Gotchas

- WebKit skips buttons on Tab by default on macOS, so the Tab steps of the toolbar are read in the engines the run installs.
- `verify-primitives` holds each hook on the server and against its model, and `verify-formal-roving-index` every step of the toolbar's keys, beyond the setup the section shows.
