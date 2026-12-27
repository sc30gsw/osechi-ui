---
name: verify-formal-pagination
description: Model-checks with TLC, on a hand-written TLA+ model, which page one Pagination shows and where focus sits as its user presses a page, First, Previous, Next or Last, its app takes, refuses or writes the page, the number of pages changes and it is disabled and enabled, and replays every step of the model's state graph against the kernel in packages/core/src/pagination-states.ts that Pagination calls and against the built Pagination in the browser. Use when a change edits Pagination or its parts, packages/core/src/Pagination*.tsx, packages/core/src/pagination-states.ts, packages/core/src/create-pagination-edge.ts, packages/core/src/pagination-pressed.ts, packages/core/src/pagination-focus.ts, packages/core/src/pagination-context.ts, formal/pagination, tests/formal-pagination-differential.test.ts, tests/support/formal-pagination-successors.ts, packages/core/tests/pagination-model.browser.test.tsx or packages/core/tests/pagination.browser.test.tsx.
---

# Verify formal pagination

## The promise

A press moves the page of a `Pagination` that holds its own, always to a page there is. Where the app holds the page, only the app moves it. First and Previous are disabled on the first page, Next and Last on the last one. When the control that has focus becomes disabled because it now leads nowhere, the active page takes focus, also where the browser took focus off the control before the page moved. Focus that sits in the app is never taken, and a page that stays keeps it. A focused page that goes gives its focus to the page in its place, or to the last one. A press that the app has not answered is forgotten once the user moves focus on or presses elsewhere, so a page that comes later takes no focus.

When this breaks, a keyboard user who presses Next to the end lands at the top of the document, or a list that reloads takes the focus out of a field.

`formal/pagination/Pagination.tla` is the hand-written TLA+ specification of that behaviour: who holds the page, the page, how many there are, whether all is disabled, where focus sits, and the edge control that was pressed and has not been answered. TLC checks every rule of `Pagination.cfg`. `tests/formal-pagination-differential.test.ts` ties the model to the kernel: from each of the 204 states TLC reaches, the steps the kernel gives are the ones the model takes. `packages/core/tests/pagination-model.browser.test.tsx` ties the model to the page: it takes every step from every state on the built `Pagination`.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/pagination-states.ts`: `lastPage`, `isAtEnd`, `givesFocusAway`, `landingOrder`, `inThePlaceOf` | The pure kernel: the last page, which edge control leads nowhere, when it gives its focus away, which control is offered it first and which one follows a page that goes. |
| `packages/core/src/pagination-focus.ts`: `focusFrom`, `keepFocusWithin` | It says where focus sits, and gives the focus of a page that goes to the page in its place. Only the browser replay covers it. |
| `packages/core/src/create-pagination-edge.ts`: `createPaginationEdge` | It reads where focus sits before and after the page changes, and moves it. Only the browser replay covers it. |
| `packages/core/src/pagination-pressed.ts`: `createPressedEdge` | It remembers the edge control that was pressed, and forgets it when focus moves on or the page is pressed. Only the browser replay covers it. |
| `packages/core/src/PaginationRoot.tsx`, `packages/core/src/PaginationItems.tsx` | The moves reach the state, and a page keeps its element. Only the browser replay covers them. |
| `formal/pagination` | The model `Pagination.tla` with its `.cfg`, its chart setup `Pagination.chart.ts` and its view `Pagination.view.ts`. |
| `tests/formal-pagination-differential.test.ts`, `tests/support/formal-pagination-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 204. |
| `packages/core/tests/pagination-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |
| `packages/core/tests/pagination.browser.test.tsx` | What one step of the model does not show: when a press the app refused is forgotten, and where focus goes when a page change waits for its rows. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-pagination
```

A break that TLC reports is a rule of the model: read its path with pstack `/statechart`. A break of the first replay is a kernel and a model that differ. A break of the browser replay names the last steps taken: take them by hand before you call the model wrong.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Up to three pages, which begin at 1 and all show. The page that is active may lie beyond the last one after the number of pages shrinks.
- A press is a press on the control that has focus, as by Enter.
- `leave` is a press of the pointer where nothing takes focus. The replay sends the `pointerdown` and takes focus off by itself.
- Engines differ in when they take focus off a button that is disabled. The browser replay takes it off after each step, where the model says that nothing has focus.

## What this does not check

- `startValue`, pages left out, the responsive label, links in place of buttons and the parts composed by hand, which the `Pagination` entries of `verify-component-spec` check.
- Which pages show around the active one, which `verify-primitives` checks for `createPagination`.
- A press while the page or the number of pages loads.
