# TimeGrid

A `TimeGrid` of `@osechi/dates` shows the times it is given as a grid of buttons, one of which can be chosen. `TimeValue` writes one time as text.

## Sub-features

- `time-grid-press`: a press chooses a time, `aria-pressed` says so, and a second press on it keeps it.
- `time-grid-default`: a grid starts at its `defaultValue`, and a press moves the choice.
- `time-grid-deselect`: with `allowDeselect` a second press clears the time the app keeps, and `TimeValue` writes that time.
- `time-grid-keyboard`: Tab reaches each time, and Space and Enter choose it.
- `time-grid-theme`: the radius and the root class that `OsechiProvider` gives `TimeGrid` reach it from the core library.
- `time-grid-settings`: each setting of a grid changes it when switched on, and gives it back when switched off.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `TimeGrid` section below `Day`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Choice.** Press one time, then another, then that one again. `apps/playground/tests/time-grid.e2e.ts` drives "a press chooses a time and tells it to assistive technology, a press on another time moves the choice, and a second press on it keeps it".
- **The app's own time.** Press the last time of the second grid twice and read the text below it. `apps/playground/tests/time-grid.e2e.ts` drives "with allowDeselect the app's own time follows a press, and a second press clears it".
- **The first choice.** Read the chosen time of the third grid, then press the last one. `apps/playground/tests/time-grid.e2e.ts` drives "a grid starts at its defaultValue, and a press moves the choice".
- **Keyboard.** Focus the first time, press Space, Tab and Enter. `apps/playground/tests/time-grid.e2e.ts` drives "Tab reaches each time, and Space and Enter choose it".
- **The provider's theme.** Read the corners and the class of the second grid. `apps/playground/tests/time-grid.e2e.ts` drives "the provider's theme gives a TimeGrid its radius and its root class".
- **Settings.** Switch each checkbox on and off. `apps/playground/tests/time-grid.e2e.ts` drives one test for each setting, such as "minTime 11:00 changes a TimeGrid when it is switched on, and gives it back when it is switched off".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to choose in `A time the app keeps` and to clear it. `apps/playground/tests/dev/agent-times.e2e.ts` drives "chooses a time of a TimeGrid and clears it".

## Gotchas

- The second grid starts from `11:30:00`, which chooses the button that shows `11:30`.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of `TimeGrid`.
