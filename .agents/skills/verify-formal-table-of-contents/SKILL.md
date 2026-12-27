---
name: verify-formal-table-of-contents
description: Model-checks with TLC, on a hand-written TLA+ model, which controls one TableOfContents shows, which of them is active and which has the focus, as the headings are read and read again, the page scrolls, headings come and go and a control is pressed, with initialData that has ids, has none or is not given, and replays every step of the model's state graph against the kernel in packages/core/src/table-of-contents-states.ts that TableOfContents calls and against the built TableOfContents in the browser. Use when a change edits TableOfContents, packages/core/src/TableOfContents.tsx, packages/core/src/create-heading-controls.ts, packages/core/src/table-of-contents-states.ts, createScrollSpy, formal/table-of-contents, tests/formal-table-of-contents-differential.test.ts, tests/support/formal-table-of-contents-successors.ts or packages/core/tests/table-of-contents-model.browser.test.tsx.
---

# Verify formal table of contents

## The promise

A `TableOfContents` shows `initialData`, with no active control, until the headings of the page are read. From then on it shows what the last reading found, and one control is active when it found any. A heading that comes or goes changes nothing until the app reads the page again. A control whose heading stays keeps its element and its focus over a reading, by the heading's id. Where `initialData` gave no id, the first reading joins the control to the heading at its place, and from then on the control follows that heading. A press on a control brings its heading to the top and makes the control active, and before the reading it scrolls nothing.

When this breaks, the focus drops to the page as it hydrates, the list and the page disagree without a call, two controls or none are marked, or a press goes to another heading.

`formal/table-of-contents/TableOfContents.tla` is the hand-written TLA+ specification of that behaviour, for two headings. TLC checks every rule of `TableOfContents.cfg`. `tests/formal-table-of-contents-differential.test.ts` ties the model to the kernel: from each of the 284 states TLC reaches, the steps the kernel gives are the ones the model takes. `packages/core/tests/table-of-contents-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a built `TableOfContents` and reads the controls, the active one, the focus and where the page is.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/table-of-contents-states.ts`: `shownHeadings`, `headingsAtPlaces` | The pure kernel that says which headings show, by which key each control is kept, and which headings the first reading joins to a control without an id. |
| `packages/core/src/create-heading-controls.ts`: `createHeadingControls` | It gives the kernel `initialData` and what `createScrollSpy` read, keeps the controls by the kernel's keys and what the first reading joined, and scrolls to the heading at a press. Only the browser replay covers it. |
| `packages/core/src/TableOfContents.tsx`: `TableOfContents` | It draws and marks the controls. Only the browser replay covers it. |
| `packages/primitives/src/create-scroll-spy.ts`: `createScrollSpy` | The nearest heading and the element a press scrolls to. The successors restate both, so only the browser replay covers them. |
| `formal/table-of-contents` | The model `TableOfContents.tla` with its `.cfg`, its chart setup `TableOfContents.chart.ts` and its view `TableOfContents.view.ts`. |
| `tests/formal-table-of-contents-differential.test.ts`, `tests/support/formal-table-of-contents-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 284. |
| `packages/core/tests/table-of-contents-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-table-of-contents
```

A break that TLC reports is a rule of the model: read its path with pstack `/statechart`. A break of the first replay is a kernel and a model that differ. A break of the browser replay names the steps to take on the page.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Each heading has an id of its own, and the page is long enough to bring each heading to the top.
- A press uses the click of the library, not one from `getControlProps`.

## What this does not check

- A real scroll: the browser replay moves the headings by script. The drive `apps/playground/tests/table-of-contents.e2e.ts` scrolls the page.
- The end of a page that is too short to bring its last headings to the top.
- The server's markup and hydration, which `packages/core/tests/table-of-contents-server.test.tsx` and the drive check.
- The focus on a control that a reading moves to another place in the list, where the engine has no `moveBefore`, as WebKit: Solid takes the element out and puts it back, and the focus is lost.
- Headings with no id or the same id, which the `TableOfContents` entries of `verify-component-spec` check.
