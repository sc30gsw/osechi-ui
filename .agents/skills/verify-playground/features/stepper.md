# Stepper

A `Stepper` shows the steps of a task and the content of the active one. It holds its step, or the app does through `active`, or a `createStepper` given as `controller` does.

## Sub-features

- `stepper-move`: a press, Enter or Space on a step makes it active, and its content takes the place of the last one, which is removed.
- `stepper-controller`: `Back`, `Next`, `Start again`, `To the last` and `Skip to the end` move the first stepper through its `createStepper`, up to `Stepper.Completed`.
- `stepper-settings`: each switch, from `Vertical` to `Right to left`, changes one prop of the first stepper.
- `stepper-step`: each switch, from `Busy` to `Always open`, changes one prop of its `Payment` step.
- `stepper-refused`: with `Refuse` on, the app keeps the step of the parcel, and says which one was asked for.
- `stepper-loaded`: in the section `Stepper of loaded data`, steps, one step, the active step and a step's label and press come from data that loads, with a `Loading` around each `Stepper`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Stepper` section below `Visually hidden`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Move, then each setting off and on.** `apps/playground/tests/stepper.e2e.ts` drives "a press moves the step and its content, and each setting changes the stepper": it hides the rest of the page, captions the state before and after each step, and reads the active step, the content and the look of a part.
- **The settings of one step.** The same file drives "each setting of one step changes that step alone".
- **The app's own step.** The same file drives "an app that refuses keeps its step, and a stepper with no handler takes no press".
- **A phone.** The same file drives "on a phone the steps stay in the page and take a finger, across, down and with labels below".
- **Loaded data.** `apps/playground/tests/stepper-loaded.e2e.ts` drives "takes a press on each step and shows its content, with %s" once for each of the four steppers, in the page as the server streamed it.
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to press the step `Packed`. `apps/playground/tests/dev/agent-presses.e2e.ts` drives "goes back to the first step of a Stepper".

## Gotchas

- `Keep content` creates every content at once, so the card field is in the page before its step is active.
- The icon of a step that is completed slides for 220 ms, so a drive waits for its text.
