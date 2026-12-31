# Accordion

The `Accordion` section shows five accordions. The modelled one has Shipping, Returns and a disabled Warranty, opens one item at a time over 400ms, moves focus with the arrows, Home and End with `loop`, and counts its panels' `onTransitionStart` and `onTransitionEnd` calls on the page. The kept one has Postage, Exchange and a disabled Cover, with `disableCollapse`, so a press on the open item leaves it open, and `keepMounted={false}`, so a closed panel holds no content. The styled one is `multiple`, `separated`, draws its chevrons on the left, wraps each control in an `h4`, removes a closed panel's content with `keepMounted={false}`, and follows the app's `value`, which the page prints as `Open items`. The fourth is `unstyled` with `chevron={null}`, so its parts have no look of the library and no chevron, and its panels still open and close over 400ms. The last one has a button beside the Address control. Under `prefers-reduced-motion: reduce` a panel opens and closes at once.

## Sub-features

- `accordion-initial` shows every modelled and kept item closed and the styled accordion's `Sizes` open, with scripts on and off.
- `accordion-press` opens an item over its duration and closes it, one item at a time in the modelled accordion.
- `accordion-handlers` calls the panel's `onTransitionStart` and `onTransitionEnd` once per change of its own item, and not when another item changes.
- `accordion-keys` opens and closes by Enter and Space, and moves focus with ArrowDown, ArrowUp, Home and End past the disabled control.
- `accordion-model` agrees with `formal/accordion/Accordion.tla.ts` at every step from every state it reaches.
- `accordion-controlled` follows the app's `value` and `onChange` with several items open, and unmounts a closed panel.
- `accordion-look` separates the styled items, puts each chevron before its label and each control in an `h4`.
- `accordion-content-on-open` grows a panel that mounts its content only while it is open to that content's height.
- `accordion-unstyled` drops the look of every part and draws no chevron.
- `accordion-unstyled-motion` grows and shrinks an unstyled panel over its duration.
- `accordion-beside-button` leaves an item as it is when the button beside its control is pressed, and moves focus from control to control past the button.
- `accordion-reduced-motion` opens and closes a panel at once under `prefers-reduced-motion: reduce`.
- `accordion-outside` opens and closes the items with buttons outside the accordion, through the controller of `createAccordion`, in a section of its own.
- `accordion-details` sizes the chevrons, gives them room, holds them still and squares the items, in a section of its own. One control has an icon, one a chevron of its own, and each closed panel is hidden another way.

## How to get to it (user POV)

- Follow the `Accordion` link, or scroll to the `Accordion` section below the `Emphasise` button.
- Press Shipping, then Returns, then press a focused control's arrows, Home and End.
- Press Colours and Sizes in the styled accordion and read `Open items`.
- Scroll on to the `Accordion details` section for one button per setting.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Initial.** Open the page with scripts on and off. `apps/playground/tests/accordion.test.ts` drives "the modelled and kept accordions start with every item closed, the styled one with the app's value open, and the section has its link".
- **Press and handlers.** Press Shipping twice. `apps/playground/tests/accordion.e2e.ts` drives "a press opens an item over its duration and closes it, calling its panel's handlers once per change": the panel's height is partway, then the counters read 1, then 2. `apps/playground/tests/accordion-contracts.e2e.ts` drives "a press on a control whose panel holds no content while closed grows the panel to its content's height over its duration" on the kept accordion.
- **Keys.** `apps/playground/tests/accordion.e2e.ts` drives "Enter and Space on a focused control open and close its item, and one item opens at a time" and "the disabled Warranty control takes no focus from the keys and opens nothing when pressed".
- **Every step of the model.** `apps/playground/tests/accordion.model.e2e.ts` replays each press and key from each of the 7 states the model reaches from the modelled accordion's start, and from the states it reaches from the kept accordion's start.
- **Controlled and look.** `apps/playground/tests/accordion.e2e.ts` drives "the styled accordion follows the app's value, opens several items and unmounts a closed panel" and "the styled accordion separates its items and draws each chevron before its label".
- **No look and no chevrons.** `apps/playground/tests/accordion-contracts.e2e.ts` drives "unstyled takes the look off the items, the controls and the panels, and a null chevron draws none" on the fourth accordion of the section, and "a panel of an unstyled accordion still grows and shrinks over its duration" on the same one.
- **A button beside a control.** Press `Edit address`, then Address. `apps/playground/tests/accordion.e2e.ts` drives "a button beside a control keeps its whole label and leaves the item as it is, and the arrows go from control to control".
- **Details.** `apps/playground/tests/accordion-details.e2e.ts` drives "the chevrons take a size, a width and no turn, the items take their corners, an icon stands beside a label, and each closed panel is kept, hidden or gone".
- **From outside.** `apps/playground/tests/accordion-outside.e2e.ts` drives "each button opens or closes the items, and a press on an item tells the app too".
- **Reduced motion.** `apps/playground/tests/accordion.e2e.ts` drives "where the user asks for reduced motion, a panel opens and closes at once, and reports the end of each change".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the props, the variables and the look; `verify-formal-accordion` holds the open set and focus for every disabled set, `multiple`, `disableCollapse` and `loop`. This drive proves them on the hydrated page for the playground's modelled and kept setups.
