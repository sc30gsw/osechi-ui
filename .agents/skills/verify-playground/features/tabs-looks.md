# Tabs looks

Twenty-four lists of three tabs show the looks a `Tabs` takes. The default variant underlines the selected tab, the outline variant draws its edge on three sides and rounds it by `radius`, and the pills variant fills it. The inset variant draws a line under the label alone, the pill-compact variant a small pill with no row behind it, the contained variant a pill in a row as wide as its tabs, and the enclosed variant joins the tab to the edge of its panel. Pills in yellow take the text that meets its contrast, or white with `autoContrast={false}`. An inverted list draws its line above the tabs, and a vertical list sits on the left or the right of its panels. A grown list gives its tabs one width, a centred one centres them, one tab takes its own colour, one its own variant, and one its own `tabindex`. A third tab sits at the end of its list by `ml="auto"`, and another is a link. Each first tab shows a section before and after its label. One list is `unstyled`. One list keeps its hidden panels by `display: none`.

## Sub-features

- `variant` sets `data-variant` on the list and its tabs; the default draws a 2px line, outline a 1px edge rounded by `radius`, and pills a filled tab. `inset` draws a 3px line as wide as the label, `pill-compact` a 26px pill, `contained` a pill in a row that hugs its tabs, and `enclosed` a tab with no edge towards its panel. When a user picks a tab, the mark slides to it, but for `outline`.
- `color` fills the selected pill or draws the selected line, `autoContrast` picks its text, and a tab's own `color` wins over its list's.
- `inverted` moves a horizontal list's line above the tabs; `placement` puts a vertical list on the left or the right, with its line on that side.
- `variant` on one tab sets that tab's `data-variant` and its look; the other tabs keep the list's.
- `tabindex` on a tab stands over the one the list gives it, so `Tab` can stop on a tab that is not selected.
- `unstyled` drops the look of the list, the tabs and the panels with that of the root.
- `grow` makes every tab as wide as the others while its label fits, and `justify` sets its `justify-content`.
- `tabSection` renders `leftSection` and `rightSection` as one part with `data-position`.
- `keepMountedMode="display-none"` keeps a hidden panel's content and hides it by an inline `display: none`; `activity`, the default, hides it by the SDK's rule alone.

## How to get to it (user POV)

- Follow the link `Tabs looks` in the section's line, or scroll to the `Tabs looks` section.
- Press `Second` in the list `Hidden by display none`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each look.** Read the section with scripts off and on. `apps/playground/tests/tabs-looks.test.ts` drives "each variant, placement and colour draws its own look, a tab's own colour wins with its own text on a pill, a grown list shares its width, a centred one centres its tabs, a third tab sits at the end of its list, and each tab shows its sections before and after its label".
- **The mark slides.** Press `Third` in a list of the default and the pills variant. `apps/playground/tests/tabs-contracts.e2e.ts` drives "it slides to the tab a user picks and then stays with that tab, as a line and as a pill".
- **keepMountedMode.** Press a tab in the hydrated page. `apps/playground/tests/tabs-looks.e2e.ts` drives "with keepMountedMode display-none a hidden panel keeps its content and is hidden by its style, and the panel a click selects is shown" and "in a list of the default keepMountedMode, a hidden panel keeps its content with no style of its own".
- **A member's own props.** Read the lists `Grown` and `A pill tab among line tabs`, then press `Tab` from `First` in `A third tab with its own tab stop`. `apps/playground/tests/tabs-contracts.e2e.ts` drives "every tab of a grown list is as wide as the others, whatever its label", "a tab with its own variant is drawn as a pill while the other tabs keep the line" and "Tab goes from the selected tab to the tab whose own tabindex is 0".
- **Unstyled.** Read the lists `Pills variant` and `Unstyled pills`, then press `Second` in the latter. `apps/playground/tests/tabs-contracts.e2e.ts` drives "an unstyled Tabs drops the look of its list, tabs and panels, and still selects a tab".
- **Forced colours.** Read the first tab of a list of each variant. `apps/playground/tests/tabs-contracts.e2e.ts` drives "with forced colours the selected tab of every variant draws a line, and the others draw none".

## Gotchas

- A tab that is not selected takes the visual reference's muted colour, but for `outline`, which keeps the text colour. The muted colour is 4.43:1 on the light page; `tests/support/contrast-exceptions/Tabs.ts` names the pair.
- The selected tab draws its own mark at rest. While the mark slides, the tab is transparent and an element of the role `presentation` in the list draws it, so read a tab's look once that element is gone.
- `verify-visual-spec` and `verify-component-spec` hold every look and the Styles API reach from `Tabs`; this drive shows them on a page.
