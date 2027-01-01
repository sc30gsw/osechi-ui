# Pagination

A `Pagination` shows the pages of a list and moves between them. It holds its page, or the app does through `value`, or a `createPagination` given as `controller` does.

## Sub-features

- `pagination-move`: a press or Enter on a page or an arrow moves the page, and the text under the pagination names the page and the last arrow.
- `pagination-focus`: an arrow that its own press turns off gives focus to the active page.
- `pagination-settings`: each switch, from `Edges` to `Right to left`, changes one prop of it.
- `pagination-controller`: the `Chapters` pagination and the text under it read one `createPagination`.
- `pagination-parts`: `Steps` is composed of the parts, and shows its label in place of the pages.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Pagination` section below `Visually hidden`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Move, then each setting off and on.** `apps/playground/tests/pagination.e2e.ts` drives "a press moves the page, focus goes to the active page at each end, and each setting changes the pagination": it hides the rest of the page, captions the state before and after each step, and reads the controls that show, the active page, focus and the look of a control.
- **Controller and parts.** The same file drives "a controller moves two readers at once, and composed parts swap their pages for a label".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to turn `Search results` to page 12, then to page 21 of 20. `apps/playground/tests/dev/agent-presses.e2e.ts` drives "turns a Pagination to a page, and is told that a page past the last one is none".

## Gotchas

- `Narrow` makes the pagination 320 pixels wide, and the pages are still in the page then, hidden.
- An arrow that leads nowhere is disabled, so a drive reads focus and does not press it again.
