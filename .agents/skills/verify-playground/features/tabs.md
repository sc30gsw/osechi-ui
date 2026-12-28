# Tabs

A user selects a tab with a click or a key, moves along the list with the arrows, Home and End, steps over disabled tabs, and reaches the selected tab's panel. Controlled, held, generated and shadow-root lists keep the same promises.

## Sub-features

- `tabs-before-script` arrives with the default tab selected and only its panel shown, by the library's own stylesheet, before any script runs.
- `tabs-click` selects a tab and shows its panel alone, with the tab pointing at its panel by the ids the root's id starts.
- `tabs-arrows` moves focus along the orientation, and selects where arrows select, with the left and right arrows swapped in a right-to-left list.
- `tabs-home-end` moves focus to the first or last enabled tab.
- `tabs-disabled` keeps a disabled tab disabled, so a click on it selects nothing and an arrow steps over it.
- `tabs-manual` moves focus without selecting in the `Manual vertical` list, and Enter or Space selects.
- `tabs-deselect` selects none on a click on the selected tab of the `Optional` list.
- `tabs-controlled` shows the value the app holds in the `Controlled` list, tells the app each selection, and never selects a tab whose own handler refuses the click.
- `tabs-held` keeps showing the app's value in the `Held` list, and counts each request in `Held requests`.
- `tabs-handler-later` brings a handler that the app gives a tab after the first render to the tab.
- `tabs-generated-ids` names exactly one panel from each tab and one tab from each panel, for any values typed into `Tab values`, none of them blank.
- `tabs-shadow-root` keeps focus and the arrow keys of the `In a shadow root` list across a step over a disabled tab.
- `tabs-tab-key` enters a list at its selected tab and leaves it for the panel, and Shift+Tab leaves it from the tab a click focused and, in `Manual vertical`, from a tab an arrow focused, which holds the tab stop while it has focus; Tab then comes back at the selected tab.
- `tabs-click-focus` fires no blur, focusout, focus or focusin on a click on the tab that has focus.
- `tabs-look` gives the selected tab the text colour and its edge and the other tabs the muted colour, slides the pill to the tab a user picks, runs the colour transition unless the user asks for reduced motion, keeps a border under forced colours, and wraps a list wider than its container.
- `tabs-names` points each tab at its panel only while the panel is in the page, carries the orientation, and passes axe-core at WCAG 2.2 A and AA.

## How to get to it (user POV)

- Read the lists `Account`, `Manual vertical`, `Vertical`, `Optional`, `Right to left`, `Controlled`, `Held`, `Generated` and `In a shadow root`.
- Click a tab, or focus one and press an arrow, Home, End, Enter, Space or Tab.
- Type values into the textbox `Tab values`.
- Read the outputs `Controlled value`, `Refused presses` and `Held requests`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Before any script.** Open the page with scripts off. `apps/playground/tests/tabs.test.ts` drives "arrive with the default tab selected, its panel shown and every other panel hidden, by the library's own stylesheet, a panel that a style prop, the consumer's style or the consumer's class gives a display included".
- **Click.** Click a tab. `apps/playground/tests/tabs.e2e.ts` drives "a click selects a tab, shows its panel alone and points the tab at it by the ids the root's id starts".
- **Every step from every state.** Press each key and click each tab from each state the models reach. `apps/playground/tests/tabs.model.e2e.ts` replays every step of the graphs that TLC checks, on every list of `tabsSetups` and on `Controlled` and `Held`, and `apps/playground/tests/keyboard-table.test.ts` drives "the keyboard table has rows for every list of tabs the playground renders from its setups, and for no other".
- **Long sequences.** Run generated sequences of clicks and keys from a fresh page load. `apps/playground/tests/tabs-protocol.e2e.ts` compares the page with the spec after every action.
- **Disabled.** Click a disabled tab. `apps/playground/tests/tabs.e2e.ts` drives "a disabled tab is disabled, and a click on it selects nothing".
- **Deselect.** Click the selected tab of `Optional`. `apps/playground/tests/tabs.e2e.ts` drives "with allowTabDeactivation a click on the selected tab selects none, and with keepMounted false a panel keeps its content only while it shows, unless the panel itself keeps it".
- **A key with no tab to move to.** In `Optional`, press `ArrowLeft` on the first enabled tab, then `Home`; in `Held`, press `End` on the last tab. `apps/playground/tests/tabs-keys.e2e.ts` drives "in a list that does not wrap and may deselect, an arrow with no tab to move to deselects the tab and closes its panel, Home selects it again, and a second Home keeps it" and "while the app holds its value, each End on the last tab asks the app for that tab again".
- **Controlled and held.** Click the tabs of `Controlled` and `Held`. `apps/playground/tests/tabs.e2e.ts` drives "a controlled Tabs shows the value the app holds, tells the app each selection, and a tab whose own click handler prevents the default is never selected" and "a controlled Tabs whose app changes nothing keeps showing the app's value, and tells the app each request".
- **Handler given later.** `apps/playground/tests/behaviour-seam.e2e.ts` drives "a handler the app gives a tab after the first render, of an event neither the component nor the SDK handles, reaches the tab" and "every tab stays the element it was, and an element passed as a section is created once, across a click on another tab, an arrow key, and a handler given to the list after the first render".
- **Generated ids.** Type values into `Tab values`. `apps/playground/tests/behaviour-seam.e2e.ts` drives "for generated tab values under a root id, every tab's aria-controls names exactly one element, its panel, and every panel's aria-labelledby names exactly one element, its tab", "typing a tab value that is blank leaves the generated list as it was, and the next values typed show", and "typing tab values while the generated list wraps over several rows moves neither the page nor the field".
- **Shadow root.** `apps/playground/tests/behaviour-seam.e2e.ts` drives "tabs rendered in a shadow root keep focus and their arrow keys across a selection that steps over a disabled tab".
- **Tab key.** `apps/playground/tests/tabs.e2e.ts` drives "the Tab key enters a tab list at its selected tab and leaves it for the panel, which is focusable", "in a list whose arrows only move focus, the tab an arrow focuses holds the tab stop, Shift+Tab from it leaves the list, and Tab comes back at the selected tab" and "Shift+Tab leaves a tab list from the selected tab that a click focused, whether or not it had focus before the click, Tab comes back to that tab and shows the focus ring in the primary colour, and the click shows no focus ring".
- **Click on the focused tab.** `apps/playground/tests/tabs.e2e.ts` drives "a click on the tab that has focus fires no blur, focusout, focus or focusin".
- **Look.** Read the tabs' computed style. `apps/playground/tests/tabs.e2e.ts` drives "the selected tab takes the text colour, and every other enabled tab the muted one", "the pill slides to the tab the selection moves to", "every horizontal list and its selected tab draw their edge under the tabs, and every vertical list and its selected tab draw it at their inline start", "a list wider than its container wraps, so every tab of every list outside a shadow root lies inside a narrow container, in either direction", "a tab animates its colour, and does not where the user asks for reduced motion" and "with forced colours the selected tab still differs from the others by a border, which forced colours keep".
- **Names.** `apps/playground/tests/tabs.e2e.ts` drives "every tab with a panel names it, and a tab with none names no panel", "a list, its tabs and its panels carry the orientation, and only a vertical list says so to assistive technology", "a tab names its panel only while the panel is in the page: with the panels unmounted no tab has aria-controls, and mounted again each tab names its own" and "axe-core finds no WCAG 2.2 A or AA violation in the Tabs region".

## Gotchas

- Focus after a click on a disabled tab differs by engine. The tests compare the selection there.
- A click that misses its tab fails with `the click did not reach the tab`, which is a fault of the drive, not of `Tabs`. `apps/playground/tests/tabs-protocol.e2e.ts` holds that report and what a disagreement says, which are the drive's own checks and not user paths.
- `verify-formal-tabs` holds every step from every state and the generated sequences against the models, and `verify-headless-seam` the merge order of the parts.
