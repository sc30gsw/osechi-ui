---
name: verify-modal-protocol
description: Checks that the Modal's open and closed state stays in agreement with the user's actions, for generated sequences of presses, keys and typing and not only the sequences the playground's other tests use. Use when a change edits Modal, how the app wires `opened` and `onClose`, the dialog behaviour of the UI SDK, or Solid, the Solid plugin or Playwright.
---

# Verify the modal protocol

## The promise

For any sequence of user actions, the dialog is shown (`:popover-open`) exactly when the model of the actions says it is. While it is open it is a modal (`aria-modal`), the page behind it cannot take focus, and focus is never on an element of that page. When it is closed the page behind can take focus again. Whatever closed it, `onClose` ran, so the app's own record agrees. What the user typed in it is still there after it closes and opens again.

The model has two facts, open and the typed text. Opening is only possible while closed. Escape closes. A press outside closes. The Close button closes. A press inside, Tab, Shift+Tab and typing leave it open.

## The harm when it breaks

The modal and the app disagree about whether the modal is open.

The page is usable under a modal, or stays unusable after it closed. The app thinks the modal is open while it is shut, so the next press of Open does nothing. A press inside the dialog dismisses it and loses the user's input.

## Does your change touch it?

It does if it edits any of these:

| Covered code | What the check assumes about it |
| --- | --- |
| `packages/core/src/modal-base.ts`: `createModalBase` | `Modal.Root` calls it once, and the members of the Modal read what it returns. Its `opened` is the dialog behaviour's `open` option. A close the user makes (Escape, a press on the backdrop, the Close button) reaches the app's `onClose` once, and a change the app makes to `opened` calls no `onClose`. |
| `packages/core/src/modal-states.ts`: `callsOnClose`, `mountsContent` | `createModalBase` asks it whether a close calls `onClose` and whether the content is mounted. With `closeOnEscape` and `keepMounted` as the playground sets them, every close the user makes calls `onClose` and the content stays mounted. |
| `packages/core/src/Modal.tsx`: `Modal`, and `packages/core/src/ModalRoot.tsx`, `packages/core/src/ModalOverlay.tsx`, `packages/core/src/ModalContent.tsx`, `packages/core/src/ModalHeader.tsx`, `packages/core/src/ModalTitle.tsx`, `packages/core/src/ModalCloseButton.tsx` and `packages/core/src/ModalBody.tsx` | `Modal` renders `Modal.Root` and its members, and passes its `opened`, `onClose` and behaviour props to `Modal.Root`. The dialog has one button named `Close`, the `Modal.CloseButton`, which is bound to the dialog behaviour's close slot. |
| `packages/core/src/modal-motion.ts`: `modalMotion` | It writes the exit transition's duration and delay each as a finite length or as `initial`, which the content and the overlay read as 0ms, so a closing dialog's exit transition ends and the dialog leaves the page. |
| `packages/core/src/transition-timing.ts`: `createTransitionTiming` | It gives the Modal a finite exit duration, 0 under reduced motion and in the test environment. |
| `packages/core/src/headless.ts` | It exports the SDK's `dialog` behaviour. |
| `apps/playground/src/App.tsx`, `apps/playground/src/section-order.ts` and `apps/playground/src/sections` | The page has one element with the role `dialog` that holds the text `Modal content`, a button named `Open modal`, a first button directly under `main`, a text input named `Name` inside the dialog, which the Modal keeps mounted while closed (`keepMounted`), and a paragraph that starts `The app records the modal as` and ends `opened.` or `closed.` |
| `apps/playground/tests/modal-protocol.e2e.ts` | It runs the commands against the built app in each installed engine and holds the model of the two facts. It runs the fixed sequences in `everyActionInEachRun` before the generated ones. After each action it calls `settled`. |
| `apps/playground/tests/support/settled.ts`: `settled` | It waits two frames, then for every running transition and animation that has an end, then two frames more, so a closing dialog has run its exit transition and left the page before the page is compared with the model. |
| `tests/support` | `assertPropertyWithin` of `properties.ts` runs the property within the test's time limit, and `seedFrom` of `property-seed.ts` reads its seed from `OSECHI_PROPERTY_SEED`. |
| `scripts/browser-engines.mjs` | It lists the engines the test runs on, and which of them are installed. |
| `e2e.config.ts`, `apps/playground/tests/support/e2e-playground.ts`: `test`, and `apps/playground/tests/support/opening.ts`: `opened` | `e2e.config.ts` serves the production build of the playground, `dist/server/node.js`, once for each installed engine, and gives the test its URL as `app.baseUrl`. `test` opens the page and waits for hydration before the test, and after it fails the test on any console error, warning or page error that the page it ends on recorded. `opened` loads the page afresh for each sequence and waits for hydration. |
| `playwright`, `solid-js`, `@solidjs/signals`, `@solidjs/web`, `@solidjs/compiler`, `@solidjs/vite-plugin` and `fast-check` in the catalog in `pnpm-workspace.yaml` | At the versions the catalog pins. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-modal-protocol --run
```

It builds the library and the app before the test. With `CI` set, all three engines must be installed.

## The tool and why

No model checker runs on a Solid component, so this is not a proof. The test uses fast-check's model-based commands against the built app in a real browser engine, and after every action compares the page with the model. It runs three fixed sequences first, so every action runs in every run, then generated sequences. A failing generated sequence is shrunk to the shortest one that still fails. Nothing about the modal is modelled by hand beyond the two facts above.

## What a pass covers

- Three fixed sequences per engine per run, the same each run, so every action runs in every run: open and press outside, open and press Escape, and open, press inside, Tab, Shift+Tab, type `ab`, press Close and open again.
- Then 15 generated sequences per engine per run, drawn from the fixed seed in `checks.ts`, so two runs draw the same sequences. Each sequence starts from a fresh page load.
- Seven actions: press Open modal, Escape, press outside, press inside, Close button, Tab and Shift+Tab, typing up to six letters in the Name field.

## What a pass does not cover

- The Modal with `closeOnEscape`, `closeOnClickOutside` or `keepMounted` off, and a press that starts inside the dialog and is released outside it. `verify-formal-modal` takes every step of its model from every state the playground's Modal settles in, under every setting of the three, against the page.
- A modal that is open at first load. The server renders it closed.
- A change to `keepMounted` or to the theme while the modal is open. The typed text survives it because `createModalBase` memoises whether the content mounts, which `packages/core/tests/modal.browser.test.tsx` pins and this check does not.
- Two modals open together, or a modal opened from inside another.
- Touch, the mobile back gesture, and Escape pressed while a field inside the dialog consumes it.
- Focus returning to the button that opened the dialog. Safari does not focus a button on press, so the check does not require it.
- What the dialog looks like. `apps/storybook/src/Modal.stories.tsx` shows it to a person, and `verify-visual-spec` checks the width of its content at each size from `packages/core/spec/look/Modal.ts`.
- The journey a user takes through it on the served page, which `verify-playground` drives in `.agents/skills/verify-playground/features/modal.md`.

## Reading a failure

- **An `expect` fails after `Counterexample`.** This is a real break unless it is listed below. fast-check prints a generated sequence shrunk to the shortest that still fails, such as `[press the Open modal button,press outside the dialog /*replayPath="BF:C"*/]`, and a fixed sequence whole and in double brackets. The message names the observation, such as `the dialog is shown exactly when it is open: expected true to be false`. Report it in those terms. Do not loosen the assertion.
- **`the dialog is shown exactly when it is open: expected true to be false` straight after a close.** The dialog stays shown while its exit transition runs, and the wait after each action waits only for transitions and animations that have an end. Check that the exit transition still ends.
- **`focus is on the page behind the open dialog`.** Tab and Shift+Tab may leave the dialog for the browser's own controls, so `document.body` is allowed. An element of the page behind is not.
- **A timeout in `page.goto` or a click.** The server did not start or the page is not the one in the table. Run `vp run -r build`, then the test.
- To replay one failure, run with `OSECHI_PROPERTY_SEED` set to the printed `seed`, add the printed `path` to the parameters passed to `assertPropertyWithin`, and remove it afterwards.

## When the change is intended

- A new way to close the modal: add a command class to `steps`, with its precondition and the model change, and a fixed sequence to `everyActionInEachRun` that opens the modal and closes it that way. Find its element through `real.dialog` or `inSection(page, "modal")` from `apps/playground/tests/support/in-section.ts`, and name it with `{ exact: true }` or a RegExp. `tests/rules/playground-locator-ratchet.test.ts` holds `apps/playground/tests/modal-protocol.e2e.ts` to its baseline of page-wide reads and inexact names in `tests/rules/fixtures/playground-locator-ratchet.ts`.
- A new element in the dialog that takes focus: keep the focus assertion as it is. It only forbids focus on the page behind.
- Upgrading Solid, Playwright or fast-check: change the versions in the catalog in `pnpm-workspace.yaml`, then run the check.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-modal-protocol --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
