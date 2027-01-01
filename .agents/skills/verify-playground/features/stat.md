# Stat

A `Stat` shows a number with its label, its unit, its icon and its change. `Stat.Countdown` shows the time left until a moment in the same look.

## Sub-features

- `stat-value`: the number follows the page, and rolls to its new value.
- `stat-diff`: the change under the number points up or down, and is green or red as the page says which way is good.
- `stat-loading`: a placeholder covers the number, and the change goes away.
- `stat-size`: the texts and the icons grow with the size.
- `stat-countdown`: the time left counts down to zero and tells the page once.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Stat` section. The first row of buttons changes the orders and starts a sale, and the second changes the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Changes, settings and a sale.** Press each button and read the cards. `apps/playground/tests/stat.e2e.ts` drives "follows the orders, the settings and the end of a sale".

## Gotchas

- The number of the first card rolls, so read its `aria-label` and not its text.
- `verify-component-spec` holds each prop, with a clock held by hand for the countdown. `packages/core/tests/stat-texts.test.ts` holds the texts for generated times.
