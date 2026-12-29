---
name: verify-formal-dates-selection
description: Model-checks with TLC, on a hand-written TLA+ model, what a date picker of one date, several dates or a range selects as dates are picked and hovered, the pointer leaves, a preset is chosen, the app gives another value and the type changes, with allowDeselect and allowSingleDateInRange on and off, and replays every step of the model's state graph against the kernel in packages/dates/src/internal-selection.ts. Use when a change edits packages/dates/src/internal-selection.ts, packages/dates/src/internal-selected-dates.ts, packages/dates/src/internal-periods.ts, formal/dates-selection, tests/formal-dates-selection-differential.test.ts or tests/support/formal-dates-selection-successors.ts.
---

# Verify formal dates selection

## The promise

A pick asks for one value. For one date it is that date, or none when the date is selected and may be deselected. For several dates it adds the date or takes it out. For a range it is a start, then the start and the date in order, or an empty range when the date is the start and a range of one date is not allowed. A picker whose value the app holds changes only when the app gives another value. A hovered date is held only while a range has a start and no end. A pick, the pointer leaving, a change of type and a value that is a whole range, an empty one or one with only an end all end it. A range with another start and no end keeps it.

`formal/dates-selection/DatesSelection.tla` is the hand-written TLA+ specification of that behaviour, over three periods of two dates each, so a value may hold a date inside a period that is not the one its control gives. TLC checks every rule of `DatesSelection.cfg`. The model restates the kernel in `packages/dates/src/internal-selection.ts`. `tests/formal-dates-selection-differential.test.ts` ties the two: from every state TLC reaches, the steps the kernel gives are the steps the model takes.

The picked start is not a state of its own. It is the start of a range that has no end, which `pickedStart` reads from the value.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/dates/src/internal-selection.ts`: `selectionAfter` | The pure kernel: the value a pick or a preset asks for, and the hovered date after each event. |
| `packages/dates/src/internal-selected-dates.ts`: `pickedStart`, `packages/dates/src/internal-periods.ts`: `isSamePeriod` | The start the next pick completes, and whether two dates are one control. The kernel calls both. |
| `formal/dates-selection` | The model `DatesSelection.tla` with its `.cfg`, its chart setup `DatesSelection.chart.ts` and its view `DatesSelection.view.ts`. |
| `tests/formal-dates-selection-differential.test.ts`, `tests/support/formal-dates-selection-successors.ts` | The kernel replay, and the number of states pinned, 692. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-dates-selection
```

## What holds

- A value the app holds changes only from outside. A picker that holds its own takes what it asks for.
- A range that a pick asks for is in date order, and is within one period only when that is allowed.
- The second pick of a range keeps the picked start, or empties the range.
- Several dates that a pick asks for hold each period once, when the value held each period once.
- One date is emptied by a pick only when it may be deselected.
- Only a range with a start and no end has a hovered date, and a pick ends the hover.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Dates compare as strings, which orders the years from 0000 to 9999.
- A preset has the type of the picker. The kernel does not check it.

## What this does not check

- A picker component. The replay calls the kernel alone: it writes a requested value back for a picker that holds its own, and restates by hand what such a picker asks for when its type changes. `packages/dates/src/internal-picker-selection.ts` does both for `DatePicker`, `WeekPicker`, `MonthPicker`, `QuarterPicker` and `YearPicker`, and `packages/core/tests/date-picker.browser.test.tsx`, `packages/core/tests/week-picker.browser.test.tsx` and `packages/core/tests/period-pickers.browser.test.tsx` press the components.
- A picker of days, quarters or years. The replay runs the kernel for months only, over three months. `packages/dates/tests/internal-selection.test.ts` holds the others.
- A preset or a value from the app that is out of order, is a range inside one period, or holds a period twice. A preset is asked for as it is.
- A pick from a value with a time, which no test holds.
- The marks of a control, how a date with a time is written, the forms a given date may have, a value that is no date and the order of several dates, which `packages/dates/tests/internal-selection-marks.test.ts` and `packages/dates/tests/internal-selected-dates.test.ts` hold.
- A disabled date, which the component must not pick.
