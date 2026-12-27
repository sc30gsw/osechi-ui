# Weekdays

A `DatesProvider` of `@osechi/dates` gives its settings to the date components below it and draws nothing. A `WeekdaysRow` below it shows them as the names of the seven weekdays.

## Sub-features

- `weekdays-provider`: the locale and the first day of the provider reach the row, and a change reaches it without a remount.
- `weekdays-row`: each setting of the row changes its names, its size or its cells, and its own locale wins over the provider's.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Weekdays` section below `Form`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Settings of the provider.** Switch each checkbox of the first group on and off. `apps/playground/tests/weekdays.e2e.ts` drives one test for each, such as "locale ja of DatesProvider changes the weekdays when it is switched on, and gives them back when it is switched off".
- **Settings of the row.** Switch each checkbox of the second group on and off. `apps/playground/tests/weekdays.e2e.ts` drives one test for each, such as "size lg of WeekdaysRow changes the weekdays when it is switched on, and gives them back when it is switched off".
- **Both at once.** Switch on `locale ja`, then `own locale fr`. `apps/playground/tests/weekdays.e2e.ts` drives "the row's own locale wins over the locale of its DatesProvider".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of `WeekdaysRow`, and the settings that no drawn part reads yet.
