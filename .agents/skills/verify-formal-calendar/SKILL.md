---
name: verify-formal-calendar
description: Model-checks with tla-ts, on a model in TypeScript, the level, the date and the focus of a Calendar as a label, an arrow, a month or a year is pressed, the year keys and y are used, the focus comes and goes, and an app that holds the level and the date accepts a request or gives another level, for every lowest and highest level, and replays every press and key of the model's state graph against the kernel in packages/dates/src/internal-calendar.ts that Calendar calls. Use when a change edits Calendar, packages/dates/src/internal-calendar.ts, packages/dates/src/internal-calendar-levels.ts, packages/dates/src/internal-pages.ts, formal/calendar, tests/formal-calendar-differential.test.ts or tests/support/formal-calendar-successors.ts.
---

# Verify formal calendar

## The promise

A calendar shows a level between `minLevel` and `maxLevel`. A label goes one level up and keeps the date. A month or a year goes one level down, unless it is the lowest one, where the pages stay. An arrow or a year key keeps the level, and a year key never leaves the bounds. What the app holds changes only when the app gives it. The label that was pressed hands the focus to the label of its column, or to the grid when that is no button. A picked month or year hands it to the grid. The calendar never takes the focus from elsewhere.

`formal/calendar/Calendar.tla.ts` is the model of that behaviour, for two columns that turn one page at a time and four months of bounds. It calls the kernel for the levels and for the focus after a level change. It counts the dates in months and restates the turns, because tla-ts takes minutes to read the kernel's dates. `tests/formal-calendar-differential.test.ts` ties that part to `calendarAfter`: from every state the model reaches, the steps the kernel gives are the steps the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/dates/src/internal-calendar-levels.ts`: `clampLevel`, `hasLevelAbove`, `focusAfterLevel` | The part of the pure kernel that the model calls: the levels between two bounds, whether a label leads up, and where the focus goes after a level change. |
| `packages/dates/src/internal-calendar.ts`: `calendarAfter` | The rest of the kernel, which the replay calls: the level and the date that an event asks for. |
| `packages/dates/src/internal-pages.ts`: `turnedDate`, `jumpedDate` | The date a turn or a year key asks for. The kernel calls both. |
| `formal/calendar` | The model `Calendar.tla.ts`, its chart setup `Calendar.chart.ts` and its view `Calendar.view.ts`. |
| `tests/formal-calendar-differential.test.ts`, `tests/support/formal-calendar-successors.ts` | The kernel replay. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-calendar
```

## What holds

- The level is between the lowest and the highest.
- A label has the focus only while it is a button, and an arrow only while it is enabled.
- A page that the user reaches holds a date in the bounds.
- A calendar that holds its own page takes what it asks for. One whose page the app holds changes only from the app.
- The focus leaves only with the user.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The replay restates by hand what the component does around the kernel: that a request is written back when the calendar holds its own page, that a disabled arrow hands the focus to the grid, that the focus comes and goes, and that an app takes a request or gives another level.

## What this does not check

- When an arrow is disabled, which the replay restates. `packages/dates/tests/internal-pages.test.ts` holds it.
- The arrow keys, Home, End, Page Up and Page Down among the controls of a page, which `packages/dates/tests` and `packages/core/tests/calendar-page-focus.browser.test.tsx` hold.
- A page with nothing enabled in its grid, where an arrow or the label takes the focus, and Enter held on an arrow. `packages/core/spec/Calendar.ts` and `packages/core/tests/calendar-page-focus.browser.test.tsx` hold them.
- An app that gives another date without being asked, and one that holds only the level or only the date.
- `static`, the native selects and the callbacks' order, which the entries of `packages/core/spec/Calendar.ts` hold.
- The component on a page beyond the walks of `apps/playground/tests/calendar.e2e.ts` and of the spec, and the replay of one setup's graph in `apps/playground/tests/calendar.model.e2e.ts`.
