---
name: verify-formal-color-scheme-toggle
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/animated/src/internal-covered-press.ts, which colour scheme a ColorSchemeToggle ends in as it is pressed by key and by a pointer that goes down and up over the button or beside it, before the browser has drawn the new page, while the circle grows over the page and after it, with the animation on or off, and replays every step of the model's state graph against the built component in the browser project. Use when a change edits ColorSchemeToggle, packages/animated/src/internal-covered-press.ts, packages/animated/src/internal-scheme-changer.ts, packages/animated/src/internal-circle.ts, packages/animated/src/internal-covered-presses.ts, formal/color-scheme-toggle or packages/animated/tests.
---

# Verify formal color scheme toggle

## The promise

Every press counts once. However fast the presses come, the page ends in the scheme that their number means. While the circle grows, the browser's picture of the page lies over the button and takes the pointer, and a press on the picture over the button counts as a press on the button. A press that is held until the circle has ended counts too. A press that starts or ends beside the button counts no more than it does at rest. Once the circle has ended and the pointer is up, the component hears nothing outside the button.

`formal/color-scheme-toggle/ColorSchemeToggle.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/animated/src/internal-covered-press.ts`, through which the component decides when it listens to the page and which press it holds, so tla-ts checks the model's rules on the code that ships. `packages/animated/tests/color-scheme-toggle-model.browser.test.tsx` ties the model to the component: it takes every step from every state in a page whose view transitions the test moves by hand, and compares the scheme, `aria-pressed` and whether the button holds the pointer.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/animated/src/internal-covered-press.ts`: `coveredPressAfter`, `hearsPresses` | The pure kernel that holds whether the picture may cover the button and whether a press on it is held, and decides when the component listens to the page. |
| `packages/animated/src/internal-scheme-changer.ts`: `createSchemeChanger` | That each press changes the scheme once, in the order of the presses, and that only the last circle uncovers the page. |
| `packages/animated/src/internal-circle.ts` | That the circle starts at the middle of the button, reaches the farthest corner and takes `transitionDuration`. |
| `packages/animated/src/internal-covered-presses.ts` | That a press on the picture over the button reaches the button, also when it is held until the circle has ended, and that a popover around the button does not take it for a press outside. |
| `packages/animated/src/ColorSchemeToggle.tsx` | When the scheme changes at once. |
| `formal/color-scheme-toggle` | The model `ColorSchemeToggle.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts and the states its `.chart.ts` gives, 79 states. |
| `packages/animated/tests/color-scheme-toggle-model.browser.test.tsx` | The replay of the whole graph. |
| `packages/animated/tests/color-scheme-toggle.browser.test.tsx` | The same presses with the view transitions of each engine. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-color-scheme-toggle
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/color-scheme-toggle/ColorSchemeToggle.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Once no change waits for the browser, the page shows the scheme that the number of presses means.
- The component knows when a picture may cover the page, and only a press that went down over the button is held.
- A held press is heard until it is let go, also after the circle has ended.
- At rest no press outside the button is heard.
- Every press is shown in the end, as long as the browser goes on drawing.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The model ends after four presses. The browser test presses ten and eleven times.
- The browser runs the update of each view transition, also of one that a newer one skips, in the order they were started.

## What this does not check

- A second toggle on the same page. While the circle of one grows, the picture covers the other as it covers the rest of the page, and a click on the other is lost. Its keys still count.
- A mouse that goes down on the button before a key starts the circle, and up while it grows. That press is lost, because the component starts to listen with the circle.
- A button whose middle is off the page or covered, pressed by key and then clicked while the circle grows. That click is lost.
- Something that lies over a part of the button. When the button is clicked beside it, a click on it counts as the button while the circle grows.
- The round corners of the button. While the circle grows, a press in a corner of its box counts too.
- A button in a closed shadow root that is pressed again before the picture is drawn. In WebKit that press can be lost.
- A finger. `apps/playground/tests/color-scheme-toggle.test.ts` taps the button twice on a touch screen, because WebKit sends no click for a tap on the page unless the page's root listens for one.
- A view transition that the app starts itself while the circle grows.
- How smooth the circle is. No check counts the frames.
