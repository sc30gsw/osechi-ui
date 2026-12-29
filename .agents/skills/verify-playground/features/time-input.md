# TimeInput

A `TimeInput` of `@osechi/dates` is the browser's own `<input type="time">` in an `Input`, with an earliest and a latest time.

## Sub-features

- `time-input-live`: an input whose time the app holds. Each switch changes one prop of it.
- `time-input-limits`: a time before the earliest or after the latest one turns into that limit when the input is left, and the app hears of it.
- `time-input-first-time`: an input with a `defaultValue`, in a form with a reset button.
- `time-input-empty`: an input with no time has `data-empty`. Safari on a touch screen shows its placeholder then.
- `time-input-theme`: an input whose size and seconds come from `OsechiProvider`.
- `time-input-agent` lets an agent of UI SDK set a time, and tells it the limit that a time past it turns into.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `TimeInput` section below the days.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/time-input.e2e.ts` drives "a typed time reaches the app, a time outside the limits turns into the limit when the input is left, and each setting changes the input".
- **First time, reset and theme.** `apps/playground/tests/time-input.e2e.ts` drives "a form reset brings the first time back, and the app's theme gives the size and the seconds".
- **No time.** `apps/playground/tests/time-input.e2e.ts` drives "an input without a time is marked as empty until a time is typed".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to set `Opening time`, without a limit and past one. `apps/playground/tests/dev/agent-text-inputs.e2e.ts` drives "fills a time, and is told the limit that a later time turns into".

## Gotchas

- The browser writes the fields in its own language, so one shows `AM` and another does not. A drive reads the value, which is always `HH:mm` or `HH:mm:ss`.
- Only Chromium and WebKit let a page style the field that has the focus. Firefox shows its own colour there.
